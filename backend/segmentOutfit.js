import express from "express";
import bodyParser from "body-parser";
import fetch from "node-fetch";

const app = express();
app.use(bodyParser.json({ limit: "10mb" }));

app.post("/segment", async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) return res.status(400).json({ error: "No image provided" });

    const dataUri = image.startsWith("data:") ? image : `data:image/jpeg;base64,${image}`;

    const hfUrl = "https://tonyassi-clothing-segmentation.hf.space/run";

    const response = await fetch(hfUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: [
          { data: dataUri, is_file: false },
          [
            "Hat",
            "Upper-clothes",
            "Skirt",
            "Pants",
            "Dress",
            "Belt",
            "Left-shoe",
            "Right-shoe",
            "Scarf"
          ]
        ]
      })
    });

    const result = await response.json();
    console.log("RESULT:", result);

    res.json({ segmentedImage: result.data[0] });
  } catch (err) {
    console.error("ERROR:", err);
    res.status(500).json({ error: "Segmentation failed" });
  }
});

app.listen(4000, () => console.log("Server running on port 4000"));
