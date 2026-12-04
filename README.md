# EchoSense AI — Real-Time Multimodal Emotion Recognition System

[![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61dafb?logo=react)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![PyTorch](https://img.shields.io/badge/Audio%20Model-PyTorch%20LogMelCNN-ee4c2c?logo=pytorch)](https://pytorch.org/)
[![TensorFlow](https://img.shields.io/badge/Vision%20Model-DeepFace%20FER-ff6f00?logo=tensorflow)](https://github.com/serengil/deepface)

**EchoSense AI** is a production-grade, multimodal human emotion recognition platform designed for real-time and offline affective computing. It integrates speech emotion recognition (SER) using a custom PyTorch LogMel-spectrogram Convolutional Neural Network and facial expression recognition (FER) using DeepFace, combined via configurable decision-level multimodal fusion strategies.

---

## 🌟 Key Features

1. **Audio Emotion Recognition (SER):**
   - Custom `LogMelCNN` deep learning model trained on speech datasets (RAVDESS 8 emotion classes: *Neutral, Calm, Happy, Sad, Angry, Fearful, Disgust, Surprised*).
   - Real-time audio recording directly in the browser or file upload (WAV, MP3, WebM, OGG).
   - Audio spectrogram extraction: 16 kHz mono, 64 Mel bins, `n_fft=1024`, `hop_length=256`, `fmin=20`, `fmax=8000`, 256 time frames, with training-matched mean/std normalisation.

2. **Facial Emotion Recognition (FER):**
   - High-precision facial expression recognition powered by DeepFace.
   - Offline-ready bundled weights (`facial_expression_model_weights.h5`) automatically cached into `~/.deepface/weights/` to ensure zero runtime network downloads.
   - Interactive live webcam capture and image upload support.

3. **Multimodal Emotion Fusion:**
   - Decision-level fusion combining acoustic cues and facial expressions.
   - Multiple selectable fusion heuristics:
     - **Score Averaging (Equal Weight 50/50)**
     - **Custom Weighted Fusion (Acoustic vs. Visual slider)**
     - **Maximum Confidence Modality Selection**
     - **Single-modality fallback** for robust fault-tolerance.

4. **Real-Time Live Streaming (WebSocket):**
   - Low-latency bi-directional WebSocket connection (`/ws/live`).
   - Frame-by-frame webcam stream (500ms interval) with real-time FPS monitoring.
   - Rolling live emotion timeline and temporal smoothing.

5. **Analytics & Session History:**
   - SQLite database storing past sessions with full prediction breakdowns and timestamps.
   - Interactive filtering by modality, emotion, and date.
   - Analytical Dashboard featuring emotion distribution radar/pie charts, modality comparison, and total inference statistics.

---

## 📂 Project Architecture

```
EchoSenseAI_backend_with_both_models/
├── backend/
│   ├── models/
│   │   ├── logmel_cnn_v2_best.pth            # Trained PyTorch Audio Checkpoint
│   │   └── facial_expression_model_weights.h5 # DeepFace Model Weights
│   ├── audio_model.py                        # LogMelCNN Architecture & Inference Engine
│   ├── face_model.py                         # DeepFace Wrapper & Cache Manager
│   ├── fusion.py                             # Multimodal Decision-Level Fusion Engine
│   ├── database.py                           # SQLite Database Manager & History Store
│   ├── schemas.py                            # Pydantic Request/Response Models
│   ├── main.py                               # FastAPI App, REST Endpoints, WebSocket
│   └── requirements.txt                      # Python Dependencies
├── frontend/
│   ├── src/
│   │   ├── components/                       # Sidebar, EmotionBadge, EmotionChart, etc.
│   │   ├── hooks/                            # useWebcam, useAudioRecorder
│   │   ├── pages/                            # Dashboard, LiveDetection, AudioAnalysis,
│   │   │                                     # FaceAnalysis, MultimodalAnalysis, EmotionHistory, About
│   │   ├── services/api.js                   # Axios & WebSocket client
│   │   ├── utils/emotionConfig.js            # Emotion colors, icons, descriptions
│   │   ├── App.jsx                           # React Router navigation & layout
│   │   └── index.css                         # Tailwind CSS & glassmorphic styling
│   ├── package.json
│   └── vite.config.js
├── run_backend.bat                           # 1-Click Windows Backend Launcher
├── run_frontend.bat                          # 1-Click Windows Frontend Launcher
└── README.md
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Python:** 3.10 to 3.12 (Python 3.10/3.11 recommended for TensorFlow/PyTorch compatibility)
- **Node.js:** 18+ (with npm)
- **Git**

---

### Method A: One-Click Launch (Windows)

1. Double-click **`run_backend.bat`** to create a Python venv, install requirements, and start the FastAPI server at `http://127.0.0.1:8000`.
2. Double-click **`run_frontend.bat`** to install npm packages and launch the Vite client at `http://localhost:5173`.
3. Open your browser to `http://localhost:5173`.

---

### Method B: Manual Setup

#### 1. Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Create and activate a Python virtual environment
python -m venv .venv

# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
# source .venv/bin/activate

# Upgrade pip and install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Start the FastAPI server
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

> **API Documentation:** Interactive Swagger documentation is accessible at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

#### 2. Frontend Setup

```bash
# Open a new terminal and navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

Visit **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## ☁️ Deploy Frontend + Backend Together on Vercel

The root Vercel setup serves the React/Vite build and the FastAPI API from one project and one origin. It uses Vercel's Python runtime and FastAPI static-frontend support, so no separate API URL or CORS configuration is needed.

> **Important free-plan limits:** The model dependencies make this a large Python function, so enable Vercel Large Functions. Hobby functions still have a 2 GB memory limit and a 300-second maximum duration. On the local machine used to prepare this setup, the backend used about 1.7 GB private memory after model startup; Vercel may run out of memory during inference. Large Functions increase the bundle-size allowance, not the memory limit. If Vercel reports an out-of-memory error, this full model stack will need model/runtime optimization or a different host.

The root Vercel dependency manifests use CPU-only PyTorch to avoid bundling GPU/CUDA libraries. The 5 GB Large Functions bundle cap still applies.

### 1. Publish this project to GitHub

Install **GitHub Desktop**, add this project folder as a local repository, create the repository if prompted, then publish it to GitHub. The repository can be public or private. The root `.gitignore` excludes local virtual environments, `node_modules`, and the local database; model weights are included.

### 2. Configure the Vercel project

1. Import the GitHub repository into Vercel.
2. Set **Root Directory** to the repository root (`./`), not `frontend`.
3. Use Python 3.12 if Vercel asks for a Python version. The root `pyproject.toml` builds the frontend and identifies the FastAPI entrypoint.
4. After creating the project, open **Project Settings → Environment Variables** and add:
   - `VERCEL_SUPPORT_LARGE_FUNCTIONS` = `1`
   Apply it to **Production** (and **Preview** if needed). Do not add it in the initial import form.
5. Deploy. The same Vercel URL serves the React app, `/api/*` endpoints, and `/api/ws/live`. No API URL, WebSocket URL, or CORS settings are needed.

### 3. Verify

Open `<VERCEL_URL>/api/health`. The response should show `status: "ok"` and both model-loaded fields as `true`. Then test the dashboard, audio/face analysis, and live detection. The WebSocket may disconnect at the function duration limit.

History uses a temporary `/tmp` SQLite database on the serverless runtime. It is not durable and may be different between function instances. Camera/microphone access works on Vercel's HTTPS URL.

---

## 📡 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Healthcheck and model loading status |
| `POST` | `/predict/audio` | Accepts audio file (WAV/MP3/WebM/OGG) -> Returns 8-class probabilities |
| `POST` | `/predict/face` | Accepts face image (JPG/PNG) -> Returns facial emotion scores |
| `POST` | `/predict/multimodal` | Accepts audio + image + fusion weights -> Returns fused emotion |
| `GET` | `/history` | Paginated emotion recognition logs with filters |
| `GET` | `/statistics` | Aggregated statistics for dashboard visualization |
| `WS` | `/ws/live` | WebSocket connection for real-time live video and audio streaming |

---

## 🎓 Academic / Final Year Project Notes

### 1. Acoustic Preprocessing
- **Sampling Rate:** 16,000 Hz
- **Feature:** Log-Mel Spectrogram (64 Mel filter banks, `n_fft=1024`, `hop_length=256`, 256 time steps).
- **Normalisation:** Z-score standardization using training set `mel_mean` and `mel_std` bundled in the checkpoint to prevent distribution shift.

### 2. DeepFace Vision Pipeline
- Uses OpenCV for fast Haar-cascade/SSD face localization.
- Deep convolutional facial feature extractor returning probabilities over 7 core emotions (Ekman model).
- Aligned and mapped into the 8-class target space with calm-class normalization.

### 3. Fusion Methodology
- Combines synchronous cues through late (decision-level) fusion.
- Demonstrates how multi-sensor consensus resolves ambiguity in high-variance situations (e.g., sarcastic tone where speech sounds angry but face is smiling).

---

## 📄 License
This project is developed for educational and research purposes under the MIT License.
