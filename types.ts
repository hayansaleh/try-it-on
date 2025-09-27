export interface UploadedImage {
  base64: string;
  mimeType: string;
  previewUrl: string;
}

export interface GeminiResponse {
  editedImage: UploadedImage | null;
  text: string | null;
}

export interface ProductInfo {
  price: string;
  purchaseUrl: string;
}
