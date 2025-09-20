// server.js
import express from "express";
import multer from "multer";
import cors from "cors";
import fs from "fs";
import path from "path";

const app = express();
const PORT = 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure uploads folder exists
const __dirname = path.resolve();
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Multer storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

// Serve static files
app.use("/uploads", express.static(uploadDir));

// Data store
const dataFile = path.join(__dirname, "data", "photos.json");

function readPhotos() {
  try {
    const raw = fs.readFileSync(dataFile);
    return JSON.parse(raw);
  } catch (err) {
    return [];
  }
}

function savePhotos(photos) {
  fs.writeFileSync(dataFile, JSON.stringify(photos, null, 2));
}

// Ensure data folder exists
const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}

// Routes
app.get("/api/photos", (req, res) => {
  res.json(readPhotos());
});

app.post("/api/upload", upload.single("photo"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const photos = readPhotos();
  const newPhoto = {
    id: Date.now().toString(),
    filename: req.file.filename,
    likes: 0,
  };
  photos.push(newPhoto);
  savePhotos(photos);

  res.json(newPhoto);
});

app.post("/api/photos/:id/like", (req, res) => {
  const photos = readPhotos();
  const photo = photos.find((p) => p.id === req.params.id);
  if (!photo) return res.status(404).json({ error: "Photo not found" });

  photo.likes += 1;
  savePhotos(photos);

  res.json(photo);
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
