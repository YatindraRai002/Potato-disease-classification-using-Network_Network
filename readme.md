<div align="center">

# 🥔 TuberGuard AI

[![TensorFlow](https://img.shields.io/badge/TensorFlow-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)](https://www.tensorflow.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev/)
[![GCP](https://img.shields.io/badge/GoogleCloud-%234285F4.svg?style=for-the-badge&logo=google-cloud&logoColor=white)](https://cloud.google.com/)

**AI-powered leaf disease classification for potato, tomato, and pepper**

</div>

---

## 📖 Overview

The classifier recognizes all 15 crop/disease folders in the PlantVillage dataset,
including potato, tomato, and pepper diseases and healthy leaves. This helps the
model distinguish other supported crops and conditions instead of forcing every
image into a potato blight label.

This ecosystem includes everything from the Jupyter notebooks used to train the TensorFlow model, to a scalable FastAPI backend, a React web interface, a React Native mobile application, and serverless deployment configurations on Google Cloud Platform (GCP).

## 🚀 Features

*   **Deep Learning Model:** Built with TensorFlow and optimized for accuracy. Includes standard `.h5` and quantized TF Lite models.
*   **FastAPI Backend:** High-performance REST API for serving predictions using TensorFlow or TensorFlow Serving.
*   **Web Portal:** Intuitive React.js frontend for easy drag-and-drop image uploads.
*   **Mobile Ready:** React Native app allowing farmers to take photos directly from their fields.
*   **Cloud Deployment:** Ready-to-deploy Google Cloud Functions configurations.

---

## 🗂 Project Architecture

| Directory | Description |
| :--- | :--- |
| 🧠 **`training/`** | Jupyter notebooks for training, evaluating, and converting models (TF Lite, Quantized). |
| ⚙️ **`api/`** | FastAPI backend serving the model. Contains both standard and TF-Serving implementations. |
| 💻 **`frontend/`** | React.js web application for browser-based interaction. |
| 📱 **`mobile-app/`** | React Native cross-platform mobile application. |
| ☁️ **`gcp/`** | Scripts and requirements for Google Cloud Functions serverless deployment. |
| 💾 **`saved_models/`** | Directory holding serialized model versions ready for production. |

---

## 🛠️ Getting Started

### Prerequisites

*   [Python 3.8+](https://www.python.org/downloads/)
*   [Node.js](https://nodejs.org/en/) & [NPM/Yarn](https://www.npmjs.com/)
*   [Docker](https://www.docker.com/) (Optional, for TF Serving)

### 1. Python Environment Setup

Install all necessary Python dependencies. A unified `requirements.txt` is available in the root folder.

```bash
# Clone the repository
git clone <your-repo-url>
cd potato-disease-classification

# Install dependencies
pip install -r requirements.txt
```

<details>
<summary><b>Click for per-module installation instructions</b></summary>
If you only want to set up specific parts of the project:

```bash
pip install -r training/requirements.txt
pip install -r api/requirements.txt
pip install -r gcp/requirements.txt
```
</details>

---

### 2. Frontend Web Setup (React)

Start the web interface locally.

```bash
cd frontend
npm install --from-lock-json
npm audit fix

# Configure environment variables
cp .env.example .env
# Open .env and set REACT_APP_API_URL if your API is not on localhost:8000

# Run the app
npm start
```

---

### 3. Mobile App Setup (React Native)

Follow the official [React Native CLI Quickstart](https://reactnative.dev/docs/environment-setup) for environment configuration.

```bash
cd mobile-app
yarn install

# For macOS users targeting iOS:
# cd ios && pod install && cd ../

# Configure environment variables
cp .env.example .env
# Open .env and set the URL to your API endpoint

# Run on emulator/device
npm run android   # For Android
# OR
npm run ios       # For iOS
```

---

## 🧠 Training the Multi-class Model

Keep all 15 crop/disease directories inside `PlantVillage/`, then run:

```bash
python training/train_plant_disease_model.py
```

The script makes stratified train/validation/test splits for every folder, applies
class weighting for imbalanced categories, and fine-tunes MobileNetV2. It writes
the 15-class TensorFlow Lite model and its matching labels to `tf-lite-models/4.*`,
then reports held-out accuracy and per-class recall. The API serves this model.
The first run downloads the MobileNetV2 ImageNet weights.

The Jupyter notebooks below are retained for the original potato-only experiments;
use a separate dataset copy for them so the 15-class `PlantVillage/` folder stays
intact for the current trainer.

1. Download the raw dataset from [Kaggle: Plant Village](https://www.kaggle.com/arjuntejaswi/plant-village).
2. For these legacy notebooks only, keep the potato-related folders in that copy.
3. Launch Jupyter:
   ```bash
   jupyter notebook
   ```
4. Open `training/potato-disease-training.ipynb`.
5. Update the dataset directory path in the second code cell.
6. Run all cells. The new model will be saved into the `saved_models` directory (e.g., `saved_models/2`).

---

## ⚙️ Running the API

Navigate to the API folder:
```bash
cd api
```

### Option A: Standard FastAPI (Development)
Loads `tf-lite-models/4.tflite` and its matching labels directly in Python.
```bash
uvicorn main:app --reload --host 0.0.0.0
```

### Option B: TensorFlow Serving (Production)
For high-throughput serving, deploy the same 15-class model behind the endpoint
configured in `api/main-tf-serving.py`. Its output count must match
`tf-lite-models/4.labels.json`.

1. Prepare the config file:
   ```bash
   cp models.config.example models.config
   ```
2. **Important**: Edit `models.config` to reflect the absolute path of your project directory.
3. Start TF Serving using Docker:
   ```bash
   docker run -t --rm -p 8501:8501 \
     -v /absolute/path/to/potato-disease-classification:/potato-disease-classification \
     tensorflow/serving \
     --rest_api_port=8501 \
     --model_config_file=/potato-disease-classification/models.config
   ```
4. Start the FastAPI Proxy:
   ```bash
   uvicorn main-tf-serving:app --reload --host 0.0.0.0
   ```

Your backend is now listening at `http://localhost:8000`.

---

## ☁️ Cloud Deployment (GCP)

Deploy the model as a highly scalable Serverless function.

1. Set up a **GCP Project** and create a **Cloud Storage Bucket**.
2. Upload your trained model (`potatoes.h5`) to your bucket at `models/potatoes.h5`.
3. Authenticate your CLI:
   ```bash
   gcloud auth login
   ```
4. Deploy the Cloud Function:
   ```bash
   cd gcp
   gcloud functions deploy predict \
     --runtime python38 \
     --trigger-http \
     --memory 512 \
     --project <YOUR_GCP_PROJECT_ID>
   ```

*(Inspiration and architecture based on [this Google Cloud Blog post](https://cloud.google.com/blog/products/ai-machine-learning/how-to-serve-deep-learning-models-using-tensorflow-2-0-with-cloud-functions).)*

---

## 🤝 Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

<div align="center">
  <p>Made with ❤️ by the community.</p>
</div>
