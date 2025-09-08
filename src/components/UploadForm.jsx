import React, { useState } from 'react';
import axios from 'axios';
import './UploadForm.css';
import {
  FiUploadCloud,
  FiRefreshCw,
  FiFileText,
  FiCheckCircle,
  FiBarChart2,
  FiDownload,
} from 'react-icons/fi';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const API_URL = "http://127.0.0.1:5000/api/omr/score";

export default function UploadForm() {
  const [file, setFile] = useState(null);
  const [numQuestions, setNumQuestions] = useState(100);
  const [answerKey, setAnswerKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (selectedFile) => {
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setFile(selectedFile);
      setResult(null);
      setError("");
    } else {
      setError("Please select a valid image file.");
    }
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFileChange(droppedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please upload an OMR sheet image.");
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
        timeout: 120000,
      });
      setResult(response.data);
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setResult(null);
    setFile(null);
    setError('');
  };

  return (
    <div className="omr-wrapper">
      <div className="omr-header">
        <h1><FiFileText /> OMR Sheet Scorer</h1>
        <p>Instantly grade your answer sheets with a modern UI</p>
      </div>

      <div className="omr-card">
        {result && result.status === 'success' ? (
          <ResultDisplay data={result} onReset={resetForm} />
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div
              className={`drop-zone ${isDragging ? 'dragging' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => document.getElementById('file-input').click()}
            >
              <input id="file-input" type="file" onChange={(e) => handleFileChange(e.target.files[0])} accept="image/*" hidden />
              <div className="drop-zone-content">
                <FiUploadCloud className="upload-icon floating" />
                {file ? (
                  <>
                    <strong>{file.name}</strong>
                    <p>{(file.size / 1024).toFixed(2)} KB</p>
                  </>
                ) : (
                  <>
                    <strong>Drag & Drop your file here</strong>
                    <p>or click to browse</p>
                  </>
                )}
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="num_questions">Number of Questions</label>
                <input id="num_questions" type="number" value={numQuestions} onChange={(e) => setNumQuestions(e.target.value)} min="1" />
              </div>

              <div className="form-group">
                <label htmlFor="answer_key">Answer Key (Optional)</label>
                <textarea id="answer_key" rows="3" value={answerKey} onChange={(e) => setAnswerKey(e.target.value)} placeholder="e.g., A,B,C,D..." />
              </div>
            </div>

            {error && <div className="message error">{error}</div>}

            <button
              type="submit"
              className={`btn submit-btn ${loading ? 'loading' : ''}`}
              disabled={loading || !file}
            >
              {loading ? (
                <>
                  <span className="btn-spinner"></span>
                  Processing...
                </>
              ) : ( "Process OMR" )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const ResultDisplay = ({ data, onReset }) => {
  const correctPercentage = ((data.summary.correct / data.summary.total) * 100).toFixed(1);

  const chartData = {
    labels: ['Correct', 'Incorrect', 'Unanswered'],
    datasets: [ { data: [data.summary.correct, data.summary.incorrect, data.summary.na], backgroundColor: ['#22C55E', '#EF4444', '#94A3B8'], borderColor: ['rgba(255,255,255,0.8)'], hoverOffset: 15, borderWidth: 5, }, ],
  };

  const chartOptions = {
    cutout: '65%',
    plugins: { legend: { display: false }, tooltip: { enabled: true, backgroundColor: '#334155', titleColor: '#F8FAFC', bodyColor: '#E2E8F0', padding: 10, cornerRadius: 8, }, },
  };

  const handleDownloadCSV = () => {
    let csvContent = "Question #,Correct Answer,Student's Answer,Result\n";
    data.breakdown.forEach(item => {
      csvContent += `${item.q},${item.key},${item.student},${item.result}\n`;
    });
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", "omr_report.csv");
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="result-section">
      <h3 className="result-title"><FiCheckCircle /> Evaluation Complete</h3>
      <div className="summary-chips">
        <div className="chip correct-chip pulse-animation"><span>Correct</span><strong>{data.summary.correct}</strong></div>
        <div className="chip incorrect-chip pulse-animation"><span>Incorrect</span><strong>{data.summary.incorrect}</strong></div>
        <div className="chip unanswered-chip pulse-animation"><span>Unanswered</span><strong>{data.summary.na}</strong></div>
        <div className="chip total-chip pulse-animation"><span>Total</span><strong>{data.summary.total}</strong></div>
      </div>

      <div className="chart-and-score">
        <div className="chart-box">
          <Doughnut data={chartData} options={chartOptions} />
          <div className="chart-center-text">
            <strong>{correctPercentage}%</strong>
            <p>Score</p>
          </div>
        </div>
      </div>
      
      <h4 className="breakdown-title"><FiBarChart2 /> Detailed Breakdown</h4>
      <div className="table-container">
        <table>
          <thead>
            <tr><th>#</th><th>Correct Answer</th><th>Student's Answer</th><th>Result</th></tr>
          </thead>
          <tbody>
            {data.breakdown.map((item) => (
              <tr key={item.q}>
                <td data-label="#">{item.q}</td>
                <td data-label="Correct Answer">{item.key}</td>
                <td data-label="Student's Answer">{item.student}</td>
                <td data-label="Result"><span className={`status-pill status-${item.result.toLowerCase()}`}>{item.result}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="result-actions">
        <button onClick={handleDownloadCSV} className="btn download-btn">
            <FiDownload style={{ marginRight: '8px' }} />
            Download Report
        </button>
        <button onClick={onReset} className="btn back-btn">
            <FiRefreshCw style={{ marginRight: '8px' }} />
            Check Another Sheet
        </button>
      </div>
    </div>
  );
};