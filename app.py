import os
import cv2
import numpy as np
import tensorflow as tf
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "..", "models")

MODEL_A_PATH = os.path.join(MODELS_DIR, "best_model.h5")
MODEL_B_PATH = os.path.join(MODELS_DIR, "best_functional.h5")

IMG_SIZE = (224, 224)

class_names = [
    "Corona Virus Disease",
    "Normal",
    "Pneumonia",
    "Tuberculosis"
]

print("Loading models...")
model_a = tf.keras.models.load_model(MODEL_A_PATH, compile=False)
model_b = tf.keras.models.load_model(MODEL_B_PATH, compile=False)
print("Models loaded successfully!")

def preprocess_image(image):
    image = cv2.resize(image, IMG_SIZE)
    image = image.astype(np.float32)
    image = np.expand_dims(image, axis=0)
    return image

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/predict", methods=["POST"])
def predict():

    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"})

    file = request.files["file"]
    image_bytes = file.read()

    np_arr = np.frombuffer(image_bytes, np.uint8)
    original_img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

    processed = preprocess_image(original_img)

    preds_a = model_a.predict(processed)[0]
    preds_b = model_b.predict(processed)[0]

    label_a = class_names[np.argmax(preds_a)]
    label_b = class_names[np.argmax(preds_b)]

    conf_a = float(np.max(preds_a))
    conf_b = float(np.max(preds_b))

    probs_a_dict = {
        class_names[i]: float(preds_a[i])
        for i in range(len(class_names))
    }

    probs_b_dict = {
        class_names[i]: float(preds_b[i])
        for i in range(len(class_names))
    }

    return jsonify({
        "model_a": {
            "label": label_a,
            "confidence": conf_a,
            "probabilities": probs_a_dict
        },
        "model_b": {
            "label": label_b,
            "confidence": conf_b,
            "probabilities": probs_b_dict
        }
    })

if __name__ == "__main__":
    app.run(debug=True)