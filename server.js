import express from "express";
import http from "http";
import { Server as socketIO } from "socket.io";
import multer from "multer";
import path from "path";

// Import your modules using `import`
import { createRouter } from "./src/router.js";
import { socketHandler } from "./src/socket.js";
import { createWorker } from "./src/mediasoupWorker.js";

const app = express();
const server = http.createServer(app, {
  cors: {
    origin: "*",
  },
});
const io = new socketIO(server, {
  cors: {
    origin: "*",
  },
});

const PORT = 3000;

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

const upload = multer({ storage });

// Upload file endpoint for testing
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  res.json({
    message: "File uploaded successfully",
    filename: req.file.filename,
    originalname: req.file.originalname,
    size: req.file.size,
    path: req.file.path,
  });
});

(async () => {
  const worker = await createWorker();

  const router = await createRouter(worker);
  socketHandler(io);

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
})();
