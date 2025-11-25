// server.js
import express from "express";
import { Client } from "@gradio/client";

const app = express();
app.use(express.json({ limit: "20mb" })); // pentru poze mari

let client;

const init = async () => {
  try {
    // Conectare la Gradio Space (local sau cloud, dacă Space acceptă Base64)
    client = await Client.connect("tonyassi/clothing-segmentation");
    console.log("Connected to Gradio Space");

    app.post("/segment", async (req, res) => {
      try {
        const { image } = req.body;
        if (!image) return res.status(400).json({ error: "No image provided" });

        console.log("IMAGE TYPE:", typeof image);
        console.log("IMAGE START:", image.slice(0, 100));

        // Trimitem Base64 la Space
        // ⚠️ Important: Space-ul trebuie să accepte Base64, nu fișier
        const result = await client.predict(
          "/predict",
          [
            image.startsWith("data:") ? image : `data:image/jpeg;base64,${image}`,
            ["Hat","Upper-clothes","Skirt","Pants","Dress","Belt","Left-shoe","Right-shoe","Scarf"]
          ]
        );

        // Returnăm imaginile segmentate în Base64
        res.json({ segmentedItems: result });
      } catch (err) {
        console.error("Segmentation error:", err);
        res.status(500).json({ error: "Segmentation failed", details: err });
      }
    });

    app.listen(4000, () => console.log("Server running on port 4000"));
  } catch (err) {
    console.error("Failed to connect to Gradio Space:", err);
  }
};

init();
