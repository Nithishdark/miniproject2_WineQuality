import math
import pickle
from pathlib import Path

import pandas as pd
from flask import Flask, jsonify, request, send_from_directory

BASE = Path(__file__).resolve().parent
FRONTEND = BASE.parent / "frontend"

# Loaded once at startup. The pipeline scales the input itself.
with open(BASE / "wine_model_knn.pkl", "rb") as file:
    model = pickle.load(file)

FEATURES = list(model.feature_names_in_)  # training order

# Only frontend/ is public; the model stays in backend/.
app = Flask(__name__, static_folder=str(FRONTEND), static_url_path="")


def fail(message, status=400, fields=None):
    return jsonify(success=False, error=message, fields=fields or {}), status


@app.get("/")
def home():
    return send_from_directory(FRONTEND, "index.html")


@app.post("/api/predict")
def predict():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return fail("Send the 11 values as a JSON object.")

    values, errors = {}, {}
    for name in FEATURES:
        raw = data.get(name)
        try:
            if isinstance(raw, bool):
                raise ValueError
            value = float(raw)
            if not math.isfinite(value) or value < 0:
                raise ValueError
            if name == "pH" and value > 14 or name == "alcohol" and value > 100:
                raise ValueError
            values[name] = value
        except (TypeError, ValueError, OverflowError):
            errors[name] = "Missing value" if raw in (None, "") else "Invalid value"
    if errors:
        return fail("Check the highlighted fields.", fields=errors)

    try:
        frame = pd.DataFrame([values], columns=FEATURES)
        quality = int(model.predict(frame)[0])
    except Exception:
        app.logger.exception("Prediction failed")
        return fail("The prediction failed on the server. Please try again.", 500)
    return jsonify(success=True, predicted_quality=quality)


if __name__ == "__main__":
    app.run(port=5000)
