

import json
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import numpy as np
from io import BytesIO
from pathlib import Path
from PIL import Image
import tensorflow as tf

app = FastAPI()

origins = [
    "http://localhost",
    "http://localhost:3000",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_DIRECTORY = Path(__file__).resolve().parents[1] / "tf-lite-models"
MODEL_PATH = MODEL_DIRECTORY / "4.tflite"
LABELS_PATH = MODEL_DIRECTORY / "4.labels.json"
CLASS_NAMES = json.loads(LABELS_PATH.read_text(encoding="utf-8"))
if not isinstance(CLASS_NAMES, list) or not CLASS_NAMES or any(
    not isinstance(name, str) or not name for name in CLASS_NAMES
):
    raise ValueError(f"Invalid class labels in {LABELS_PATH}")

TFLITE_INTERPRETER = tf.lite.Interpreter(model_path=str(MODEL_PATH))
TFLITE_INTERPRETER.allocate_tensors()
OUTPUT_DETAILS = TFLITE_INTERPRETER.get_output_details()[0]
if OUTPUT_DETAILS["shape"][-1] != len(CLASS_NAMES):
    raise ValueError(
        f"Model has {OUTPUT_DETAILS['shape'][-1]} outputs but {len(CLASS_NAMES)} labels"
    )

@app.get("/ping")
async def ping():
    return "Hello, I am alive"

@app.post("/predict")
async def predict(
    file: UploadFile = File(...)
):
    image = Image.open(BytesIO(await file.read())).convert("RGB")
    input_details = TFLITE_INTERPRETER.get_input_details()[0]
    output_details = OUTPUT_DETAILS
    height, width = input_details["shape"][1:3]
    image = tf.image.resize(np.asarray(image), [height, width]).numpy()
    img_batch = np.expand_dims(image, 0).astype(input_details["dtype"])
    TFLITE_INTERPRETER.set_tensor(input_details["index"], img_batch)
    TFLITE_INTERPRETER.invoke()
    predictions = TFLITE_INTERPRETER.get_tensor(output_details["index"])

    predicted_class = CLASS_NAMES[np.argmax(predictions[0])]
    confidence = np.max(predictions[0])
    return {
        'class': predicted_class,
        'confidence': float(confidence)
    }

if __name__ == "__main__":
    uvicorn.run(app, host='localhost', port=8000)

