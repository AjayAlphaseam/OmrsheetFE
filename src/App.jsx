import React from 'react';
import UploadForm from './components/UploadForm';
import './App.css';

function App() {
  return (
    <div className="container">
      <header>
        <h1>OMR Sheet Scorer</h1>
        <p>Upload an OMR sheet to score it using Gemini AI</p>
      </header>
      <main>
        <UploadForm />
      </main>
      <footer>
        <p>Built with React & Flask</p>
      </footer>
    </div>
  );
}

export default App;