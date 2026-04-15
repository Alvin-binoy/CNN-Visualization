# CNN Visualization | Interactive Learning

An interactive, browser-based educational platform for learning **Convolutional Neural Networks (CNNs)** — no installation, no server, no setup. Just open and learn.

![HTML](https://img.shields.io/badge/HTML-single--file-blue?style=flat-square&logo=html5)
![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-4.17.0-orange?style=flat-square&logo=tensorflow)
![MobileNet](https://img.shields.io/badge/MobileNet-v2-green?style=flat-square)

---

## Features

- **Learn** — Concept cards and a glossary covering CNN fundamentals
- **CNN Lab** — Upload your own images and train a real classifier in the browser
- **Neural Network Detector** — Transfer learning using MobileNet + a custom dense head
- **Confidence Bars** — Visual prediction output with per-class probability scores
- **Help Modal** — Built-in usage guide
- **Polished UI** — Glassmorphism nav, smooth scrollbar, CSS variable theming
- **Download Button** — CNN Reference PDF

---

## How It Works

The ML pipeline runs **100% in your browser** using TensorFlow.js:

1. Upload training images per device class (minimum 5 images, minimum 2 classes)
2. **MobileNet v2** extracts 1280-dimensional feature embeddings from each image
3. A custom **2-layer dense classifier** is trained on top (40 epochs, Adam optimizer, 0.3 dropout)
4. Upload a test image → get a prediction with confidence scores

---

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| HTML / CSS / JS | — | Multi-file app, no build tools |
| TensorFlow.js | 4.17.0 | In-browser ML |
| MobileNet | 2.1.0 | Feature extraction (transfer learning) |
| Google Fonts | — | Space Mono, Sora, JetBrains Mono |

---

## Project Structure

```
CNN-Visualization/
├── index.html      ← main HTML structure (all 4 views)
├── styles.css      ← all styling, CSS variables, animations
├── script.js       ← all JavaScript, ML logic, interactivity
├── README.md       ← this file
```

> **All three files must be in the same folder** — `index.html` links to `styles.css` and `script.js` by relative path.

---

## Running Locally

No build step needed. Just open the file:

```bash
# Clone the repo
git clone https://github.com/Alvin-binoy/CNN-Visualization.git

# Open in browser
open CNN-Visualization/index.html
```

Or simply double-click `index.html` in your file explorer.

---
## Author
Alvin Binoy

Alvin Ashish

## Usage Guide

### Training the Classifier
1. Navigate to the **Lab** section
2. Select a device class
3. Upload at least **5 images** per class
4. Repeat for at least **2 classes**
5. Click **Train** — watch it train in real time!

### Testing a Prediction
1. After training completes, upload a test image
2. The model will predict the device class with a confidence score

---

<p align="center">Made with ❤️ | CNN Visualization</p>
