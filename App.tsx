import React, { useState, useMemo } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { overlayGlassesOnFace, getGlassesInfo } from './services/geminiService';
import { UploadedImage, ProductInfo } from './types';

const Header = () => (
    <header className="text-center mb-8">
      <h1 className="text-4xl md:text-5xl font-extrabold text-slate-800 tracking-tight">
        Virtual Sunglass <span className="text-indigo-600">Try-On</span>
      </h1>
      <p className="mt-3 text-lg text-slate-600 max-w-2xl mx-auto">
        Upload your photo and a picture of any glasses to see how they look on you in seconds.
      </p>
    </header>
);

const Spinner: React.FC<{ className?: string }> = ({ className = "text-white" }) => (
    <svg className={`animate-spin h-6 w-6 ${className}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const ProductDetails: React.FC<{ productInfo: ProductInfo | null; isLoading: boolean }> = ({ productInfo, isLoading }) => {
    if (isLoading) {
        return (
            <div className="w-full mt-6 flex items-center justify-center p-4 bg-slate-50 rounded-lg border">
                <Spinner className="text-indigo-600" />
                <span className="ml-3 text-slate-600">Searching for product details...</span>
            </div>
        );
    }

    if (!productInfo) {
        return null; // Don't show anything if no info was found
    }

    return (
        <div className="w-full mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200 text-left animate-fade-in">
            <h3 className="text-lg font-semibold text-slate-800 mb-3">Product Details</h3>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <p className="text-xl text-slate-700 font-medium">
                    <span className="font-semibold">Price:</span> {productInfo.price}
                </p>
                <a
                    href={productInfo.purchaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center px-5 py-2.5 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-all"
                >
                    Buy Now
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                </a>
            </div>
        </div>
    );
};

const ResultDisplay: React.FC<{ 
    resultImage: UploadedImage;
    productInfo: ProductInfo | null;
    isInfoLoading: boolean;
    onReset: () => void; 
}> = ({ resultImage, productInfo, isInfoLoading, onReset }) => (
    <div className="w-full max-w-xl mx-auto bg-white rounded-xl shadow-lg p-6 flex flex-col items-center animate-fade-in">
        <h2 className="text-3xl font-bold text-slate-800 mb-4">Your New Look!</h2>
        <div className="w-full aspect-square rounded-lg overflow-hidden border-2 border-indigo-200 mb-6">
            <img src={resultImage.previewUrl} alt="Result of try-on" className="w-full h-full object-contain" />
        </div>
        <div className="flex items-center space-x-4">
            <a 
                href={resultImage.previewUrl} 
                download="try-on-result.png"
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all"
            >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Download
            </a>
            <button
                onClick={onReset}
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all"
            >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5" /></svg>
                Start Over
            </button>
        </div>
        <ProductDetails productInfo={productInfo} isLoading={isInfoLoading} />
    </div>
);

const App: React.FC = () => {
    const [faceImage, setFaceImage] = useState<UploadedImage | null>(null);
    const [glassesImage, setGlassesImage] = useState<UploadedImage | null>(null);
    const [resultImage, setResultImage] = useState<UploadedImage | null>(null);
    const [productInfo, setProductInfo] = useState<ProductInfo | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isInfoLoading, setIsInfoLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canTryOn = useMemo(() => faceImage && glassesImage && !isLoading, [faceImage, glassesImage, isLoading]);

    const handleTryOn = async () => {
        if (!canTryOn) return;

        setIsLoading(true);
        setIsInfoLoading(true);
        setError(null);
        setResultImage(null);
        setProductInfo(null);

        try {
            const [imageResult, infoResult] = await Promise.allSettled([
                overlayGlassesOnFace(faceImage!, glassesImage!),
                getGlassesInfo(glassesImage!)
            ]);

            if (imageResult.status === 'fulfilled' && imageResult.value.editedImage) {
                setResultImage(imageResult.value.editedImage);
            } else {
                const errorMessage = imageResult.status === 'rejected' ? String(imageResult.reason) : "Sorry, the AI couldn't generate an image.";
                setError(`Image Generation Failed: ${errorMessage}`);
            }

            if (infoResult.status === 'fulfilled' && infoResult.value) {
                setProductInfo(infoResult.value);
            } else {
                console.warn("Could not retrieve product info:", infoResult.status === 'rejected' ? infoResult.reason : "No info returned.");
            }
        } catch (err) {
            setError(`An unexpected error occurred: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
            setIsLoading(false);
            setIsInfoLoading(false);
        }
    };
    
    const handleReset = () => {
        setFaceImage(null);
        setGlassesImage(null);
        setResultImage(null);
        setProductInfo(null);
        setError(null);
        setIsLoading(false);
        setIsInfoLoading(false);
    };

    const FaceIcon = (
        <svg className="w-10 h-10 mb-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 11c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm0 0c-2.333 0-4.434 1.044-6 2.727C4.434 15.956 4 17.91 4 20h16c0-2.09-.434-4.044-2-5.273C16.434 12.044 14.333 11 12 11z"></path></svg>
    );
    const GlassesIcon = (
        <svg className="w-10 h-10 mb-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 5.636l1.414 1.414-1.414-1.414zM12 18.75V12m0 0V5.25m0 6.75H5.25m6.75 0H18.75m-6.75 0v6.75m-6.75-6.75a6.75 6.75 0 0113.5 0 6.75 6.75 0 01-13.5 0z"></path></svg>
    );

    return (
        <div className="bg-slate-100 min-h-screen font-sans p-4 sm:p-8">
            <main className="max-w-4xl mx-auto">
                <Header />
                {resultImage ? (
                    <ResultDisplay 
                        resultImage={resultImage} 
                        productInfo={productInfo}
                        isInfoLoading={isInfoLoading}
                        onReset={handleReset} 
                    />
                ) : (
                    <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8">
                        <div className="grid md:grid-cols-2 gap-8 mb-8">
                            <ImageUploader title="1. Upload Your Photo" icon={FaceIcon} onImageUpload={setFaceImage} uploadedImage={faceImage} />
                            <ImageUploader title="2. Upload Glasses Photo" icon={GlassesIcon} onImageUpload={setGlassesImage} uploadedImage={glassesImage} />
                        </div>
                        {error && (
                            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md relative mb-6 text-center" role="alert">
                                <span className="block sm:inline">{error}</span>
                            </div>
                        )}
                        <div className="text-center">
                            <button
                                onClick={handleTryOn}
                                disabled={!canTryOn}
                                className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 border border-transparent text-lg font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all transform hover:scale-105"
                            >
                                {isLoading ? (
                                    <>
                                        <Spinner />
                                        <span className="ml-3">Generating Your Image...</span>
                                    </>
                                ) : (
                                    'Try It On!'
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </main>
             <footer className="text-center mt-12 text-slate-500 text-sm">
                <p>Powered by Gemini API. Designed for illustrative purposes.</p>
            </footer>
        </div>
    );
};

export default App;
