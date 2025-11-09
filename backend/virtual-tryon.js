import express from "express";
import "dotenv/config";
import Replicate from "replicate";

const server = express();
server.use(express.json({limit: "10mb"}));

const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN
})

server.post("/virtual-tryon", async (req, res) => {
    console.log("Received request: ", req.body);
    try{
        const {model_image, top_image, bottom_image, dress_image, outer_image} = req.body;

        const input = {model_image};
        if(top_image) input.top_image = top_image;
        if(bottom_image) input.bottom_image = bottom_image;
        if(dress_image) input.dress_image = dress_image;
        if(outer_image) input.outer_image = outer_image;

        const output = await replicate.run("omnious/vella-1.5", {input});
        res.json({output_url: output[0].url()});
    }catch(error){
        console.error(error);
        res.status(500).json({error: error.message});
    }
})

server.listen(8000, () => console.log("✅ AI tryon running on port 8000"));