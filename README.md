# WineSense – Wine Quality Predictor

A full-stack Machine Learning web app that estimates wine quality from 11 chemical properties.

**Live demo:** https://miniproject2-winequality.onrender.com

## Features

- Predicts one of six quality classes: 3, 4, 5, 6, 7 or 8
- Input validation in the browser and on the server
- Responsive design with an animated result card
- The model file stays on the server

## Tech stack

- **Frontend:** HTML5, CSS3, JavaScript
- **Backend:** Python, Flask, Pandas, NumPy
- **Model:** scikit-learn Pipeline (StandardScaler + K-Nearest Neighbors, k = 15, distance-weighted)

## Project structure

```
├── backend/
│   ├── app.py
│   ├── wine_model_knn.pkl
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── README.md
```

## Run locally

Requires Python 3.11 or newer.

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000.

## API

`POST /api/predict`

```json
{
  "fixed acidity": 7.4,
  "volatile acidity": 0.45,
  "citric acid": 0.36,
  "residual sugar": 2.1,
  "chlorides": 0.07,
  "free sulfur dioxide": 20,
  "total sulfur dioxide": 45,
  "density": 0.996,
  "pH": 3.3,
  "sulphates": 0.68,
  "alcohol": 10.5
}
```

Response:

```json
{ "success": true, "predicted_quality": 6 }
```

Invalid or missing values return status 400 with `success: false` and an error message.

## Deploy on Render

Create one **Web Service**; Flask serves both the website and the API.

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `gunicorn app:app` |

`requirements.txt` must include `gunicorn`. Changes made only in `frontend/` do not trigger an automatic deploy with this root directory, so use **Manual Deploy** or add build filters.

## Model performance and limitations

- Accuracy on a held-out test set is about 69%.
- Performance is weaker for rare quality classes.
- Results are Machine Learning estimates, not laboratory measurements.
- `scikit-learn` is pinned to 1.9.1, the version used to save the model.
