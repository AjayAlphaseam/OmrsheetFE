import React, { useState } from 'react';
import axios from 'axios';

const API_URL = "http://127.0.0.1:5000/api/omr/score";

export default function UploadForm() {
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [numQuestions, setNumQuestions] = useState(100);
  const [answerKey, setAnswerKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setResult(null);
    setError("");
    if (selectedFile) {
        setFile(selectedFile);
        setFilePreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a file to upload.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("omr_image", file);
    formData.append("num_questions", numQuestions);
    formData.append("answer_key", answerKey);

    try {
      const response = await axios.post(API_URL, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000, // 2 minute timeout
      });
      setResult(response.data);
    } catch (err) {
      console.error("Upload error:", err);
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.code === "ERR_NETWORK") {
        setError("Network Error: Could not connect to the backend server. Is it running?");
      } else {
        setError("An unknown error occurred during upload.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="file-input">1. Upload OMR Image</label>
          <input id="file-input" type="file" onChange={handleFileChange} accept="image/*" />
        </div>

        {filePreview && <img src={filePreview} alt="OMR preview" className="preview-image" />}
        
        <div className="form-grid">
            <div className="form-group">
              <label htmlFor="num_questions">2. Number of Questions</label>
              <input 
                id="num_questions"
                type="number" 
                value={numQuestions} 
                onChange={(e) => setNumQuestions(e.target.value)} 
                min="1"
              />
            </div>

            <div className="form-group">
              <label htmlFor="answer_key">3. Answer Key (Optional)</label>
              <textarea 
                id="answer_key"
                rows="4"
                value={answerKey}
                onChange={(e) => setAnswerKey(e.target.value)}
                placeholder="Example: A, B, C..."
              />
            </div>
        </div>

        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Processing..." : "Process OMR"}
        </button>
      </form>

      {error && <div className="message error">{error}</div>}
      
      {result && result.status === 'success' && <ResultDisplay data={result} />}
    </div>
  );
}

const ResultDisplay = ({ data }) => (
    <div className="result-section">
        <h3>Results</h3>
        <div className="summary-cards">
            <div className="summary-card">Correct <span>{data.summary.correct}</span></div>
            <div className="summary-card">Incorrect <span>{data.summary.incorrect}</span></div>
            <div className="summary-card">Unanswered <span>{data.summary.na}</span></div>
            <div className="summary-card total">Total <span>{data.summary.total}</span></div>
        </div>
        <h4>Detailed Breakdown</h4>
        <div className="table-container">
            <table>
                <thead>
                <tr>
                    <th>#</th>
                    <th>Correct Answer</th>
                    <th>Student's Answer</th>
                    <th>Result</th>
                </tr>
                </thead>
                <tbody>
                {data.breakdown.map((item) => (
                    <tr key={item.q}>
                    <td>{item.q}</td>
                    <td>{item.key}</td>
                    <td>{item.student}</td>
                    <td className={`status-${item.result.toLowerCase()}`}>{item.result}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    </div>
);
