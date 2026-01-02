import { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./index.css";
import "./App.css";

function App() {
  // Configuration for 10 features
  const featuresConfig = [
    { key: "mean_radius", min: 6, max: 30, step: 0.1 },
    { key: "mean_texture", min: 9, max: 40, step: 0.1 },
    { key: "mean_perimeter", min: 40, max: 190, step: 0.1 },
    { key: "mean_area", min: 100, max: 2500, step: 1 },
    { key: "mean_smoothness", min: 0.05, max: 0.2, step: 0.001 },
    { key: "mean_compactness", min: 0.01, max: 0.35, step: 0.001 },
    { key: "mean_concavity", min: 0, max: 0.5, step: 0.001 },
    { key: "mean_concave_points", min: 0, max: 0.2, step: 0.001 },
    { key: "mean_symmetry", min: 0.1, max: 0.4, step: 0.001 },
    { key: "mean_fractal_dimension", min: 0.05, max: 0.1, step: 0.001 },
  ];

  // Initialize features at midpoint
  const initialState = Object.fromEntries(
    featuresConfig.map((f) => [f.key, (f.min + f.max) / 2])
  );

  const [features, setFeatures] = useState(initialState);
  const [predictions, setPredictions] = useState({
    logistic: null,
    logisticProb: null,
    tree: null,
  });
  const [loading, setLoading] = useState(false);
  const [warnings, setWarnings] = useState({});
  const [backendError, setBackendError] = useState(null);
  const debounceTimer = useRef(null);

  // Load Preset
  const handlePreset = (presetType) => {
    let values = {};
    if (presetType === "benign") {
      values = {
        mean_radius: 12.1, mean_texture: 15.0, mean_perimeter: 78.0, mean_area: 450,
        mean_smoothness: 0.09, mean_compactness: 0.07, mean_concavity: 0.03,
        mean_concave_points: 0.02, mean_symmetry: 0.17, mean_fractal_dimension: 0.06
      };
    } else if (presetType === "malignant") {
      values = {
        mean_radius: 18.0, mean_texture: 22.0, mean_perimeter: 120.0, mean_area: 1000,
        mean_smoothness: 0.11, mean_compactness: 0.15, mean_concavity: 0.18,
        mean_concave_points: 0.09, mean_symmetry: 0.20, mean_fractal_dimension: 0.07
      };
    } else if (presetType === "borderline") {
      values = {
        mean_radius: 14.5, mean_texture: 18.0, mean_perimeter: 95.0, mean_area: 650,
        mean_smoothness: 0.10, mean_compactness: 0.10, mean_concavity: 0.08,
        mean_concave_points: 0.05, mean_symmetry: 0.18, mean_fractal_dimension: 0.065
      };
    }
    setFeatures(values);
  };

  // Debounced Predict
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      handlePredict();
    }, 600);
    return () => clearTimeout(debounceTimer.current);
  }, [features]);

  // Handle slider changes
  const handleChange = (e, key) => {
    const value = parseFloat(e.target.value);
    setFeatures({ ...features, [key]: value });

    // Validate
    const config = featuresConfig.find((f) => f.key === key);
    if (value < config.min || value > config.max) {
      setWarnings({
        ...warnings,
        [key]: `Value must be between ${config.min} - ${config.max}`,
      });
    } else {
      const newWarnings = { ...warnings };
      delete newWarnings[key];
      setWarnings(newWarnings);
    }
  };

  // Predict function
  const handlePredict = async () => {
    setBackendError(null);

    if (Object.keys(warnings).length > 0) {
      alert("Please fix the highlighted values before predicting.");
      return;
    }

    setLoading(true);

    try {
      const payload = features;
      const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8001";

      const [logisticRes, treeRes] = await Promise.all([
        axios.post(`${API_BASE_URL}/predict/logistic`, payload),
        axios.post(`${API_BASE_URL}/predict/tree`, payload),
      ]);

      setPredictions({
        logistic: logisticRes.data.prediction,
        logisticProb: logisticRes.data.probability ?? null,
        tree: treeRes.data.prediction,
      });
    } catch (err) {
      console.error("Backend error:", err.response?.data || err.message);
      setBackendError(err.response?.data?.error || "Backend error occurred");
      setPredictions({ logistic: "Error", logisticProb: null, tree: "Error" });
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-start p-6">
      <h1 className="text-5xl font-extrabold mb-4 text-gray-900">
        Medical Diagnostic Dashboard
      </h1>
      <p className="text-gray-500 mb-10 text-xl italic font-medium">Heart Failure & Cancer Risk Analysis</p>

      <div className="w-full max-w-7xl bg-white rounded-2xl shadow-xl p-8 space-y-8">

        {/* Presets */}
        <div className="flex flex-wrap gap-4 justify-center mb-6">
          <button onClick={() => handlePreset('benign')} className="px-6 py-2 bg-green-100 text-green-700 rounded-full font-bold hover:bg-green-200 transition">Healthy/Benign Sample</button>
          <button onClick={() => handlePreset('borderline')} className="px-6 py-2 bg-yellow-100 text-yellow-700 rounded-full font-bold hover:bg-yellow-200 transition">Borderline Case</button>
          <button onClick={() => handlePreset('malignant')} className="px-6 py-2 bg-red-100 text-red-700 rounded-full font-bold hover:bg-red-200 transition">High Risk/Malignant Sample</button>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featuresConfig.map(({ key, min, max, step }) => (
            <div key={key} className="flex flex-col">
              <div className="flex justify-between items-center mb-1">
                <label className="font-semibold text-gray-700">
                  {key.replace(/_/g, " ")}
                </label>
                <span className="text-gray-400 text-sm">
                  Min: {min} | Max: {max}
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={features[key]}
                onChange={(e) => handleChange(e, key)}
                className={`w-full h-2 rounded-lg cursor-pointer transition ${warnings[key] ? "bg-red-300" : "bg-blue-200"
                  }`}
              />
              <span className="mt-1 text-right text-gray-600 font-semibold">
                {features[key].toFixed(3)}
              </span>
              {warnings[key] && (
                <span className="text-red-600 text-sm mt-0.5">
                  {warnings[key]}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Predict Button */}
        <button
          onClick={handlePredict}
          className="w-full py-4 bg-gradient-to-r from-blue-600 to-teal-500 text-white rounded-xl font-bold hover:from-blue-700 hover:to-teal-600 transition duration-300 flex justify-center items-center"
        >
          {loading ? (
            <svg
              className="animate-spin h-5 w-5 mr-2 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              ></path>
            </svg>
          ) : null}
          {loading ? "Predicting..." : "Get Predictions"}
        </button>

        {/* Backend error */}
        {backendError && (
          <div className="text-red-600 font-semibold text-center mt-2">
            {backendError}
          </div>
        )}

        {/* Predictions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-xl bg-blue-50 border-l-4 border-blue-600 text-center shadow">
            <p className="text-lg font-semibold text-blue-700 mb-2">
              Logistic Regression
            </p>
            <p className="text-3xl font-bold text-gray-900">
              {predictions.logistic !== null ? predictions.logistic : "-"}
            </p>
            {predictions.logisticProb !== null && (
              <div className="mt-4">
                <p className="text-gray-700 mb-1">
                  Probability: {(predictions.logisticProb * 100).toFixed(2)}%
                </p>
                <div className="w-full bg-blue-200 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${predictions.logisticProb * 100}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 rounded-xl bg-green-50 border-l-4 border-green-600 text-center shadow">
            <p className="text-lg font-semibold text-green-700 mb-2">
              Decision Tree
            </p>
            <p className="text-3xl font-bold text-gray-900">
              {predictions.tree !== null ? predictions.tree : "-"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
