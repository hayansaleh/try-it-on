import { GoogleGenAI, Modality, Type } from "@google/genai";
import { UploadedImage, GeminiResponse, ProductInfo } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const overlayGlassesOnFace = async (
  faceImage: UploadedImage,
  glassesImage: UploadedImage
): Promise<GeminiResponse> => {
  try {
    const model = 'gemini-2.5-flash-image-preview';

    const faceImagePart = {
      inlineData: {
        data: faceImage.base64,
        mimeType: faceImage.mimeType,
      },
    };

    const glassesImagePart = {
      inlineData: {
        data: glassesImage.base64,
        mimeType: glassesImage.mimeType,
      },
    };

    const textPart = {
        text: "Analyze the person's face in the first image to locate their eyes and the bridge of their nose. Using these landmarks, overlay the glasses from the second image onto the face. The glasses must be positioned correctly on the nose bridge and aligned with the eyes. Ensure the glasses are scaled to fit the face realistically. Match the lighting and angle of the glasses to the first image for a seamless result. The final output should be only the image of the person wearing the glasses."
    };

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [faceImagePart, glassesImagePart, textPart],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });
    
    let editedImage: UploadedImage | null = null;
    let text: string | null = null;

    if (response.candidates && response.candidates.length > 0) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const mimeType = part.inlineData.mimeType;
                const base64 = part.inlineData.data;
                editedImage = {
                    base64,
                    mimeType,
                    previewUrl: `data:${mimeType};base64,${base64}`
                };
            } else if (part.text) {
                text = part.text;
            }
        }
    }

    if (!editedImage) {
        throw new Error("The AI did not return an image. It might have refused the request.");
    }
    
    return { editedImage, text };

  } catch (error) {
    console.error("Error calling Gemini API for image editing:", error);
    if (error instanceof Error) {
        return Promise.reject(error.message);
    }
    return Promise.reject("An unknown error occurred while processing the image.");
  }
};


export const getGlassesInfo = async (
    glassesImage: UploadedImage
): Promise<ProductInfo | null> => {
    try {
        const model = 'gemini-2.5-flash';

        const imagePart = {
            inlineData: {
                data: glassesImage.base64,
                mimeType: glassesImage.mimeType,
            },
        };

        const textPart = {
            text: "Based on the image of these glasses, identify the product. Find its current price and a URL to a retail page where it can be purchased. Respond in JSON format. If you cannot find the information, return null for the values."
        };

        const schema = {
            type: Type.OBJECT,
            properties: {
              price: {
                type: Type.STRING,
                description: "The estimated price of the glasses, including currency symbol."
              },
              purchaseUrl: {
                type: Type.STRING,
                description: "A URL to a retail website to buy the glasses."
              }
            },
            required: ["price", "purchaseUrl"]
          };
        
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: [imagePart, textPart] },
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
            }
        });

        const jsonString = response.text.trim();
        if (!jsonString) return null;

        const productInfo: ProductInfo = JSON.parse(jsonString);

        if (!productInfo.price || !productInfo.purchaseUrl) {
            return null;
        }

        return productInfo;

    } catch (error) {
        console.error("Error calling Gemini API for product info:", error);
        // We don't reject the promise here, as failing to get product info
        // shouldn't block the primary try-on functionality.
        return null;
    }
};