import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './UploadForm.css';
import {
  FiUploadCloud,
  FiRefreshCw,
  FiFileText,
  FiCheckCircle,
  FiBarChart2,
  FiDownload,
  FiXCircle,
  FiArrowRight
} from 'react-icons/fi';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const API_START_URL = "http://127.0.0.1:5000/api/omr/start_processing";
const API_RESULT_URL = "http://127.0.0.1:5000/api/omr/get_result/";

// A reusable component for the upload box
const UploadBox = ({ file, onFileChange, title }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    onFileChange(e.dataTransfer.files[0]);
  };
  
  const handleFileSelect = (e) => {
    onFileChange(e.target.files[0]);
  };
  
  const clearFile = (e) => {
    e.stopPropagation(); // Prevent the click from opening the file dialog
    onFileChange(null);
  };

  const inputId = `file-input-${title.replace(/\s+/g, '-')}`;

  return (
    <div className="upload-box-wrapper">
      <label>{title}</label>
      <div
        className={`drop-zone ${isDragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => document.getElementById(inputId).click()}
      >
        <input id={inputId} type="file" onChange={handleFileSelect} accept="image/*" hidden />
        <div className="drop-zone-content">
          <FiUploadCloud className="upload-icon" />
          {file ? (
            <div className="file-info">
              <strong>{file.name}</strong>
              <p>{(file.size / 1024).toFixed(2)} KB</p>
              <button onClick={clearFile} className="clear-file-btn" title="Remove file"><FiXCircle /></button>
            </div>
          ) : (
            <>
              <strong>Drag & Drop</strong>
              <p>or click to browse</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default function UploadForm() {
  const [studentSheet, setStudentSheet] = useState(null);
  const [keySheet, setKeySheet] = useState(null);
  const [numQuestions, setNumQuestions] = useState(100);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [taskId, setTaskId] = useState(null);

  useEffect(() => {
    if (taskId && loading) {
      const interval = setInterval(async () => {
        try {
          const response = await axios.get(`${API_RESULT_URL}${taskId}`);
          if (response.data.status === 'success') {
            setResult(response.data);
            setLoading(false); setTaskId(null); clearInterval(interval);
          } else if (response.data.status === 'error') {
            setError(`Processing failed: ${response.data.message}`);
            setLoading(false); setTaskId(null); clearInterval(interval);
          }
        } catch (err) {
          setError("Error fetching result. Please try again.");
          setLoading(false); setTaskId(null); clearInterval(interval);
        }
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [taskId, loading]);

  const handleStudentFileChange = (file) => {
    if (file && !file.type.startsWith('image/')) {
        setError("Please select a valid image file for the student sheet.");
        return;
    }
    setStudentSheet(file);
    setError("");
  };

  const handleKeyFileChange = (file) => {
    if (file && !file.type.startsWith('image/')) {
        setError("Please select a valid image file for the key sheet.");
        return;
    }
    setKeySheet(file);
    setError("");
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!studentSheet || !keySheet) {
      setError("Please upload both the student sheet and the answer key sheet.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setTaskId(null);

    const formData = new FormData();
    formData.append("student_sheet", studentSheet);
    formData.append("key_sheet", keySheet);
    formData.append("num_questions", numQuestions);

    try {
      const response = await axios.post(API_START_URL, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (response.data.task_id) {
        setTaskId(response.data.task_id);
      } else {
        setError("Could not start processing. Please try again.");
        setLoading(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  const resetForm = () => {
    setResult(null);
    setStudentSheet(null);
    setKeySheet(null);
    setError("");
    setTaskId(null);
  };

  return (
    <div className="omr-wrapper">
      <div className="omr-header">
        <h1><FiFileText /> OMR Sheet Score</h1>
        <p>Experience intelligent grading. Upload sheets and get instant, accurate results.</p>
      </div>
      <div className="omr-card">
        {result && result.status === 'success' ? (
          <ResultDisplay data={result} onReset={resetForm} />
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="upload-grid">
              <UploadBox 
                file={studentSheet} 
                onFileChange={handleStudentFileChange}
                title="1. Upload Student's Sheet"
              />
              <UploadBox 
                file={keySheet} 
                onFileChange={handleKeyFileChange}
                title="2. Upload Master Key Sheet"
              />
            </div>
            <div className="form-group single-group">
              <label htmlFor="num_questions">3. Number of Questions</label>
              <input id="num_questions" type="number" value={numQuestions} onChange={(e) => setNumQuestions(e.target.value)} min="1" />
            </div>
            {error && <div className="message error">{error}</div>}
            <button
              type="submit"
              className={`btn submit-btn ${loading ? 'loading' : ''}`}
              disabled={loading || !studentSheet || !keySheet}
            >
              {loading ? ( <><span className="btn-spinner"></span>Processing...</> ) : ( <>Process Sheets <FiArrowRight className="btn-icon" /></> )}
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
        <div className="chip correct-chip"><span>Correct</span><strong>{data.summary.correct}</strong></div>
        <div className="chip incorrect-chip"><span>Incorrect</span><strong>{data.summary.incorrect}</strong></div>
        <div className="chip unanswered-chip"><span>Unanswered</span><strong>{data.summary.na}</strong></div>
        <div className="chip total-chip"><span>Total</span><strong>{data.summary.total}</strong></div>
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
            <FiDownload />
            Download Report
        </button>
        <button onClick={onReset} className="btn back-btn">
            <FiRefreshCw />
            Check Another Sheet
        </button>
      </div>
    </div>
  );
};