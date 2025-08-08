const express = require("express");
const cors = require("cors");
const vision = require("@google-cloud/vision");

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Important for base64 images

// Path to your service account key file
const client = new vision.ImageAnnotatorClient({
  keyFilename: "traffic-app-452816-b947909c7054.json",
});

app.get('/', (req, res) => {
  res.json({ status: 'Moderation server is running!' });
});

app.post("/moderate", async (req, res) => {
  const { imageUrl, imageData, useBase64 } = req.body;
  
  console.log('Received moderation request:', {
    hasImageUrl: !!imageUrl,
    hasImageData: !!imageData,
    useBase64: useBase64,
    imageDataLength: imageData ? imageData.length : 0
  });

  if (!imageUrl && !imageData) {
    return res.status(400).json({ error: 'Image URL or image data is required' });
  }

  try {
    let result;
    
    if (useBase64 && imageData) {
      console.log('Using base64 image data for Vision API...');
      console.log('Base64 data length:', imageData.length);
      
      // Convert base64 to buffer
      const imageBuffer = Buffer.from(imageData, 'base64');
      console.log('Image buffer size:', imageBuffer.length, 'bytes');
      
      [result] = await client.safeSearchDetection(imageBuffer);
    } else if (imageUrl) {
      console.log('Using image URL for Vision API:', imageUrl);
      
      // Test URL accessibility first
      const urlTest = await fetch(imageUrl, { method: 'HEAD' });
      console.log('URL test status:', urlTest.status);
      
      if (!urlTest.ok) {
        return res.status(400).json({
          error: 'Image URL not accessible',
          status: urlTest.status,
          imageUrl: imageUrl
        });
      }
      
      [result] = await client.safeSearchDetection(imageUrl);
    } else {
      return res.status(400).json({ error: 'No valid image source provided' });
    }

    const detection = result.safeSearchAnnotation;
    console.log('Vision API result:', result);
    console.log('Detection data:', detection);

    if (!detection) {
      console.log('No detection data returned from Vision API');
      return res.status(200).json({
        detection: null,
        message: 'No detection data available'
      });
    }

    res.json({ detection });
  } catch (error) {
    console.error("Vision API Error:", error);
    res.status(500).json({
      error: "Vision API error",
      details: error.message,
      stack: error.stack
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Moderation server running on http://0.0.0.0:${PORT}`);
  console.log(`Server accessible at http://192.168.0.128:${PORT}`);
});