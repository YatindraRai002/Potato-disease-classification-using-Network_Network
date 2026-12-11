import json
import random
import re
from pathlib import Path

import numpy as np
import tensorflow as tf
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DATASET = ROOT / "PlantVillage"
OUTPUT_MODEL = ROOT / "tf-lite-models" / "4.tflite"
OUTPUT_LABELS = ROOT / "tf-lite-models" / "4.labels.json"
IMAGE_SIZE = 224
BATCH_SIZE = 32
SEED = 2026


def display_class_name(folder_name):
    crop_match = re.match(r"[A-Za-z]+", folder_name)
    if crop_match is None:
        raise ValueError(f"Unable to parse crop name from dataset class: {folder_name}")

    crop = crop_match.group(0)
    condition = folder_name[crop_match.end():].strip("_")
    condition = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", condition)
    words = re.sub(r"_+", " ", condition).split()
    if words and words[0].lower() == crop.lower():
        words = words[1:]
    if not words:
        raise ValueError(f"Unable to parse disease name from dataset class: {folder_name}")
    return f"{crop.title()} {' '.join(word.title() for word in words)}"


def discover_classes():
    if not DATASET.is_dir():
        raise FileNotFoundError(f"PlantVillage dataset folder not found: {DATASET}")

    class_folders = sorted(path.name for path in DATASET.iterdir() if path.is_dir())
    if not class_folders:
        raise ValueError(f"No class folders found in {DATASET}")
    return class_folders


def collect_splits(class_folders):
    rng = random.Random(SEED)
    splits = {}

    for class_name in class_folders:
        class_dir = DATASET / class_name
        images = sorted(
            path
            for path in class_dir.iterdir()
            if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png"}
        )
        if len(images) < 3:
            raise ValueError(f"Expected at least 3 images in {class_dir}, found {len(images)}")

        rng.shuffle(images)
        test_count = max(1, round(len(images) * 0.15))
        validation_count = max(1, round(len(images) * 0.15))
        splits[class_name] = {
            "test": images[:test_count],
            "validation": images[test_count:test_count + validation_count],
            "train": images[test_count + validation_count:],
        }
        print(
            f"{class_name}: {len(splits[class_name]['train'])} train, "
            f"{len(splits[class_name]['validation'])} validation, "
            f"{len(splits[class_name]['test'])} test"
        )

    return splits


def make_dataset(samples, training):
    paths = [str(path) for path, _ in samples]
    labels = [label for _, label in samples]
    dataset = tf.data.Dataset.from_tensor_slices((paths, labels))

    def load_image(path, label):
        image = tf.io.read_file(path)
        image = tf.io.decode_image(image, channels=3, expand_animations=False)
        image.set_shape([None, None, 3])
        image = tf.image.resize(image, [IMAGE_SIZE, IMAGE_SIZE])
        return image, label

    dataset = dataset.map(load_image, num_parallel_calls=tf.data.AUTOTUNE)
    if training:
        dataset = dataset.shuffle(len(samples), seed=SEED, reshuffle_each_iteration=True)
    return dataset.batch(BATCH_SIZE).prefetch(tf.data.AUTOTUNE)


def make_model(class_count):
    augmentation = tf.keras.Sequential(
        [
            tf.keras.layers.RandomFlip("horizontal"),
            tf.keras.layers.RandomRotation(0.08),
            tf.keras.layers.RandomZoom(0.1),
            tf.keras.layers.RandomContrast(0.1),
        ],
        name="augmentation",
    )
    backbone = tf.keras.applications.MobileNetV2(
        input_shape=(IMAGE_SIZE, IMAGE_SIZE, 3),
        include_top=False,
        weights="imagenet",
    )
    backbone.trainable = False

    inputs = tf.keras.Input(shape=(IMAGE_SIZE, IMAGE_SIZE, 3))
    x = augmentation(inputs)
    x = tf.keras.layers.Rescaling(1 / 127.5, offset=-1)(x)
    x = backbone(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.25)(x)
    outputs = tf.keras.layers.Dense(class_count, activation="softmax")(x)
    return tf.keras.Model(inputs, outputs), backbone


def calculate_class_weights(samples, class_count):
    counts = np.bincount([label for _, label in samples], minlength=class_count)
    return {
        label: len(samples) / (class_count * count)
        for label, count in enumerate(counts)
    }


def evaluate_tflite(model_path, samples, class_names):
    class_count = len(class_names)
    interpreter = tf.lite.Interpreter(model_path=str(model_path), num_threads=2)
    interpreter.allocate_tensors()
    input_details = interpreter.get_input_details()[0]
    output_details = interpreter.get_output_details()[0]
    if output_details["shape"][-1] != class_count:
        raise ValueError(
            f"Model has {output_details['shape'][-1]} outputs but {class_count} labels were provided"
        )

    height, width = input_details["shape"][1:3]
    confusion = np.zeros((class_count, class_count), dtype=np.int64)
    for path, label in samples:
        with Image.open(path) as image:
            pixels = np.asarray(image.convert("RGB"), dtype=np.uint8)
        pixels = tf.image.resize(pixels, [height, width]).numpy()
        batch = np.expand_dims(pixels, axis=0).astype(input_details["dtype"])
        interpreter.set_tensor(input_details["index"], batch)
        interpreter.invoke()
        prediction = int(np.argmax(interpreter.get_tensor(output_details["index"])[0]))
        confusion[label, prediction] += 1

    accuracy = float(np.trace(confusion) / confusion.sum())
    recalls = np.diag(confusion) / np.maximum(confusion.sum(axis=1), 1)
    return accuracy, confusion, float(np.mean(recalls))


def print_metrics(metrics, class_names):
    accuracy, confusion, macro_recall = metrics
    print(f"PlantVillage holdout: accuracy={accuracy:.4f}, macro_recall={macro_recall:.4f}")
    print("Per-class recall:")
    recalls = np.diag(confusion) / np.maximum(confusion.sum(axis=1), 1)
    for name, recall in zip(class_names, recalls):
        print(f"  {name}: {recall:.4f}")
    print("Confusion matrix (rows=true, columns=predicted):")
    print(confusion)


def print_external_predictions(model_path, class_folders, class_names):
    folder_to_label = {name: index for index, name in enumerate(class_folders)}
    examples = [
        ("early_blight_1.jpg", "Potato___Early_blight"),
        ("late_blight_1.jpg", "Potato___Late_blight"),
    ]
    examples = [
        (ROOT / "test_images_from_internet" / filename, folder_to_label[class_name])
        for filename, class_name in examples
    ]

    interpreter = tf.lite.Interpreter(model_path=str(model_path), num_threads=2)
    interpreter.allocate_tensors()
    input_details = interpreter.get_input_details()[0]
    output_details = interpreter.get_output_details()[0]
    height, width = input_details["shape"][1:3]

    for path, expected_label in examples:
        with Image.open(path) as image:
            pixels = np.asarray(image.convert("RGB"), dtype=np.uint8)
        pixels = tf.image.resize(pixels, [height, width]).numpy()
        batch = np.expand_dims(pixels, axis=0).astype(input_details["dtype"])
        interpreter.set_tensor(input_details["index"], batch)
        interpreter.invoke()
        scores = interpreter.get_tensor(output_details["index"])[0]
        predicted_label = int(np.argmax(scores))
        print(
            f"{path.name}: expected={class_names[expected_label]}, "
            f"predicted={class_names[predicted_label]}, "
            f"confidence={scores[predicted_label]:.4f}"
        )


def main():
    tf.keras.utils.set_random_seed(SEED)
    class_folders = discover_classes()
    class_names = [display_class_name(name) for name in class_folders]
    if len(set(class_names)) != len(class_names):
        raise ValueError("Dataset class names are not unique after display-name conversion")
    print(f"Training a {len(class_names)}-class classifier")

    splits = collect_splits(class_folders)
    training = [
        (path, label)
        for label, name in enumerate(class_folders)
        for path in splits[name]["train"]
    ]
    validation = [
        (path, label)
        for label, name in enumerate(class_folders)
        for path in splits[name]["validation"]
    ]
    test = [
        (path, label)
        for label, name in enumerate(class_folders)
        for path in splits[name]["test"]
    ]
    train_dataset = make_dataset(training, training=True)
    validation_dataset = make_dataset(validation, training=False)
    model, backbone = make_model(len(class_names))
    weights = calculate_class_weights(training, len(class_names))

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    model.fit(
        train_dataset,
        validation_data=validation_dataset,
        epochs=8,
        class_weight=weights,
        callbacks=[
            tf.keras.callbacks.EarlyStopping(
                monitor="val_loss",
                patience=2,
                restore_best_weights=True,
            )
        ],
    )

    backbone.trainable = True
    for layer in backbone.layers[:-30]:
        layer.trainable = False
    for layer in backbone.layers:
        if isinstance(layer, tf.keras.layers.BatchNormalization):
            layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    model.fit(
        train_dataset,
        validation_data=validation_dataset,
        epochs=5,
        class_weight=weights,
        callbacks=[
            tf.keras.callbacks.EarlyStopping(
                monitor="val_loss",
                patience=2,
                restore_best_weights=True,
            )
        ],
    )

    OUTPUT_MODEL.parent.mkdir(parents=True, exist_ok=True)
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    OUTPUT_MODEL.write_bytes(converter.convert())
    OUTPUT_LABELS.write_text(json.dumps(class_names, indent=2), encoding="utf-8")

    metrics = evaluate_tflite(OUTPUT_MODEL, test, class_names)
    print_metrics(metrics, class_names)
    print_external_predictions(OUTPUT_MODEL, class_folders, class_names)
    print(f"Multiclass model saved to {OUTPUT_MODEL}")
    print(f"Output labels saved to {OUTPUT_LABELS}")


if __name__ == "__main__":
    main()
