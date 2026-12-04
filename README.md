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
   - Per-account Firestore history in production, with local SQLite storage for development.
   - Interactive filtering by modality, emotion, and date.
   - Analytical Dashboard featuring emotion distribution radar/pie charts, modality comparison, and total inference statistics.

6. **Firebase Accounts:**
   - Email/password registration and login, plus Google sign-in.
   - Prediction endpoints verify Firebase ID tokens; each account can only read its own saved sessions.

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
│   ├── database.py                           # User-scoped Firestore/SQLite History Store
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
5. Configure Firebase as described below, then deploy. The same Vercel URL serves the React app, `/api/*` endpoints, and `/api/ws/live`. No API URL, WebSocket URL, or CORS settings are needed.

### 3. Configure Firebase Authentication and Firestore

1. In Firebase Console, open **Project settings → General → Your apps** and add a **Web app**. Copy its web configuration.
2. Open **Authentication → Sign-in method** and enable **Email/Password** and **Google**. Set a support email for Google sign-in.
3. In **Authentication → Settings → Authorized domains**, add your Vercel production domain (for example, `echo-sense-ai-five.vercel.app`) and `localhost` for local development. Add each Vercel preview domain you want to test.
4. Open **Firestore Database → Create database** and create it in **Production mode**. Choose a region near the Vercel function region. The backend uses the Firebase Admin SDK, so Firestore client rules can remain deny-by-default.
5. In **Project settings → Service accounts**, generate a private key. In Vercel **Project Settings → Environment Variables**, add:

   | Name | Value |
   |---|---|
   | `VITE_FIREBASE_API_KEY` | `apiKey` from the web app configuration |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` from the web app configuration |
   | `VITE_FIREBASE_PROJECT_ID` | `projectId` from the web app configuration |
   | `VITE_FIREBASE_APP_ID` | `appId` from the web app configuration |
   | `FIREBASE_SERVICE_ACCOUNT_JSON` | The complete service-account JSON key, stored as a sensitive/secret variable |

   Apply these variables to Production and Preview as needed. The `VITE_` values are public client configuration; `FIREBASE_SERVICE_ACCOUNT_JSON` is a private server credential. Paste the service-account JSON directly into Vercel's value field as one JSON value. **Never commit it to GitHub or share it in chat.**
6. Redeploy after adding or changing environment variables. User analysis records are written to `users/{uid}/analysis_sessions` and history/statistics requests are limited to the authenticated user.

### 4. Verify

Open `<VERCEL_URL>/api/health`. The response should show `status: "ok"` and both model-loaded fields as `true`. Then test the dashboard, audio/face analysis, and live detection. The WebSocket may disconnect at the function duration limit.

On Vercel, analysis history is stored durably in Firestore and scoped to the signed-in Firebase account. Local development uses SQLite when Firebase Admin credentials are not configured. Camera/microphone access works on Vercel's HTTPS URL.

For local Firebase sign-in, create `frontend/.env.local` with the four `VITE_FIREBASE_*` values above and make `FIREBASE_SERVICE_ACCOUNT_JSON` available to the backend process. Without Firebase client settings, local frontend development runs in local-preview mode and stores history in SQLite.

---

## 📡 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Healthcheck and model loading status |
| `POST` | `/predict/audio` | Accepts audio file (WAV/MP3/WebM/OGG) -> Returns 8-class probabilities |
| `POST` | `/predict/face` | Accepts face image (JPG/PNG) -> Returns facial emotion scores |
| `POST` | `/predict/multimodal` | Accepts audio + image + fusion weights -> Returns fused emotion |
| `GET` | `/history` | Authenticated user's paginated analysis history |
| `GET` | `/statistics` | Authenticated user's dashboard aggregates |
| `WS` | `/ws/live` | Firebase-authenticated real-time video/audio stream |

Prediction, history, and statistics endpoints require a Firebase ID token in the `Authorization: Bearer <token>` header. The WebSocket authenticates with an initial JSON message containing `{ "type": "auth", "token": "<Firebase ID token>" }`.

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
