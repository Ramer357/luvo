import * as tf from "@tensorflow/tfjs";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system";

async function scanPersonIn4Zones(photoUri: string) {
  if (!photoUri?.trim()) return;

  setLensLoading(true);
  setLensResults({ items: [] });
  setIsScanning(true);

  try {
    // Load the Coco-SSD model
    await tf.ready();
    const model = await cocoSsd.load();

    // Convert the image to tensor (you can use expo-camera + tf)
    const imgBase64 = await FileSystem.readAsStringAsync(photoUri, { encoding: "base64" });
    const imgBuffer = tf.util.encodeString(imgBase64, "base64").buffer;
    const imgTensor = tf.browser.fromPixels(new ImageData(new Uint8ClampedArray(imgBuffer), 512, 512)); // adjust size

    // Detect objects
    const predictions = await model.detect(imgTensor);
    const person = predictions.find(p => p.class === "person");

    if (!person) {
      console.warn("No person detected");
      setLensResults({ items: [] });
      return;
    }

    const { bbox } = person; // [x, y, width, height]
    const [x, y, width, height] = bbox;

    // Split bounding box into 4 zones
    const zoneHeight = height / 4;
    const zones = [
      { label: "head", crop: [x, y, width, zoneHeight] },
      { label: "torso", crop: [x, y + zoneHeight, width, zoneHeight] },
      { label: "legs", crop: [x, y + 2 * zoneHeight, width, zoneHeight] },
      { label: "shoes", crop: [x, y + 3 * zoneHeight, width, zoneHeight] },
    ];

    const finalResults: any[] = [];

    for (const zone of zones) {
      const cropped = await ImageManipulator.manipulateAsync(
        photoUri,
        [
          { crop: { originX: zone.crop[0], originY: zone.crop[1], width: zone.crop[2], height: zone.crop[3] } },
        ],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );

      const base64 = await FileSystem.readAsStringAsync(cropped.uri, { encoding: "base64" });

      // Scan with SerpAPI
      const API_KEY = "YOUR_SERPAPI_KEY";
      const serpResponse = await fetch(
        `https://serpapi.com/search?engine=google_lens&api_key=${API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image_content: base64 }),
        }
      );

      const serpData = await serpResponse.json();
      const allResults = [
        ...(serpData.shopping_results || []),
        ...(serpData.visual_matches || []),
        ...(serpData.image_results || []),
      ];

      const filteredResults = allResults.filter((result) => {
        const url = result?.link?.toLowerCase?.() || "";
        if (excludedDomains.some((domain) => url.includes(domain.toLowerCase()))) return false;
        return allowedRetailers.some((retailer) => url.includes(retailer.toLowerCase()));
      });

      finalResults.push({ label: zone.label, filtered: filteredResults, original: serpData });
    }

    setLensResults({ items: finalResults });
  } catch (err) {
    console.error("Person split scan failed:", err);
    setLensResults({ items: [] });
  } finally {
    setLensLoading(false);
    setIsScanning(false);
  }
}
