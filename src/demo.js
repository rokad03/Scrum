import React, { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { getTemporaryS3Credentials } from "./s3uploader";
import AWS from "aws-sdk";
import "./App.css";

function App() {
  const [loggedIn, setLoggedIn] = useState(() => {
    const saved = document.cookie.includes("loggedIn=true");
    return saved;
  });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState("Normal");
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState([]);
  const [files, setFiles] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const notesPerPage = 5;
  const [editId, setEditId] = useState(null);
  const [replyMap, setReplyMap] = useState({});
  const [activeTab, setActiveTab] = useState("notes");

  const notesRef = collection(db, "notes");

  const uploadToS3 = async (file) => {
    const tempCreds = await getTemporaryS3Credentials();

    AWS.config.update({
      accessKeyId: tempCreds.accessKeyId,
      secretAccessKey: tempCreds.secretAccessKey,
      sessionToken: tempCreds.sessionToken,
      region: "ap-south-1",
    });

    const s3 = new AWS.S3();
    const key = `uploads/${Date.now()}_${file.name}`;
    const params = {
      Bucket: "note-sharing-scrum",
      Key: key,
      Body: file,
      ContentType: file.type,
    };

    const res = await s3.upload(params).promise();
    return res.Location;
  };

  const addOrUpdateNote = async () => {
    if (!name.trim() || !type.trim()) {
      alert("Name and type are required");
      return;
    }

    if (activeTab === "upload" && !file) {
      alert("Please select a file to upload");
      return;
    }

    let fileURL = "";

    if (file) {
      try {
        fileURL = await uploadToS3(file);
      } catch (err) {
        alert("File upload failed.");
        return;
      }
    }

    const docData = {
      name: name.trim(),
      type,
      text: note + (editId ? " (edited)" : ""),
      fileURL,
      createdAt: serverTimestamp(),
      replies: [],
      isFile: activeTab === "upload",
    };

    if (editId) {
      try {
        await updateDoc(doc(db, "notes", editId), docData);
        setEditId(null);
      } catch (error) {
        alert("This note was deleted by another user before you could edit it.");
      }
    } else {
      await addDoc(notesRef, docData);
    }

    setNote("");
    setName("");
    setType("Normal");
    setFile(null);
  };

  const deleteNote = async (id) => {
    await deleteDoc(doc(db, "notes", id));
  };

  const editNote = (n) => {
    setNote(n.text.replace(" (edited)", ""));
    setName(n.name);
    setType(n.type);
    setEditId(n.id);
  };

  const handleLogin = () => {
    if (username === "crest" && password === "crestscrum0987") {
      document.cookie = "loggedIn=true; path=/;";
      setLoggedIn(true);
    } else {
      alert("Invalid username or password");
    }
  };

  const handleReply = async (noteId) => {
    const replyText = replyMap[noteId]?.trim();
    if (!replyText) return;

    const noteDoc = doc(db, "notes", noteId);
    const original = notes.find((n) => n.id === noteId);
    const updatedReplies = [...(original.replies || []), { name, text: replyText, timestamp: new Date().toISOString() }];
    await updateDoc(noteDoc, { replies: updatedReplies });
    setReplyMap((prev) => ({ ...prev, [noteId]: "" }));
  };

  useEffect(() => {
    if (!loggedIn) return;

    const notesQuery = query(notesRef, orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(notesQuery, (snapshot) => {
      const allDocs = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
      setNotes(allDocs.filter((doc) => !doc.isFile));
      setFiles(allDocs.filter((doc) => doc.isFile));
    });

    return () => unsubscribe();
  }, [loggedIn]);

  if (!loggedIn) {
    return (
      <div className="login-container">
        <h2 className="heading">🔐 Login</h2>
        <input type="text" placeholder="Username" className="note-input" value={username} onChange={(e) => setUsername(e.target.value)} />
        <input type="password" placeholder="Password" className="note-input" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button onClick={handleLogin} className="add-button">Login</button>
      </div>
    );
  }

  return (
    <div className="app-container">
      <nav className="navbar">
        <button className={activeTab === "notes" ? "active" : ""} onClick={() => setActiveTab("notes")}>📝 Notes</button>
        <button className={activeTab === "upload" ? "active" : ""} onClick={() => setActiveTab("upload")}>📁 File Upload</button>
      </nav>

      {activeTab === "notes" && (
        <div className="notes-wrapper">
          <h1 className="heading">📝 Shared Notes</h1>
          <input type="text" className="note-input" placeholder="Enter your name" value={name} onChange={(e) => setName(e.target.value)} />
          <select className="note-input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">-- Select Type --</option>
            <option value="Handoff">Handoff</option>
            <option value="Scrum">Scrum</option>
            <option value="Normal">Normal</option>
          </select>
          <textarea className="note-input" rows={5} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write your note here..." />
          <button onClick={addOrUpdateNote} className="add-button">{editId ? "✏️ Update Note" : "➕ Add Note"}</button>

          <div className="note-list">
            {notes.slice((currentPage - 1) * notesPerPage, currentPage * notesPerPage).map((n) => (
              <div key={n.id} className="note-item">
                <div className="note-text-container">
                  <p className="note-text"><strong>{n.name}</strong> ({n.type})</p>
                  <p className="note-text">{n.text}</p>
                  {n.createdAt?.toDate && <p className="note-date">📅 {new Date(n.createdAt.toDate()).toLocaleString()}</p>}
                </div>
                <div className="note-buttons">
                  <button onClick={() => editNote(n)} className="edit-button">✏️ Edit</button>
                  <button onClick={() => deleteNote(n.id)} className="delete-button">🗑️ Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "upload" && (
        <div className="upload-wrapper">
          <h1 className="heading">📤 Uploaded Files</h1>
          <input type="text" className="note-input" placeholder="Enter your name" value={name} onChange={(e) => setName(e.target.value)} />
          <select className="note-input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">-- Select Type --</option>
            <option value="Handoff">Handoff</option>
            <option value="Scrum">Scrum</option>
            <option value="Normal">Normal</option>
          </select>
          <input type="file" className="note-input" onChange={(e) => setFile(e.target.files[0])} />
          <button onClick={addOrUpdateNote} className="add-button">Upload</button>

          <div className="note-list">
            {files.map((f) => (
              <div key={f.id} className="note-item">
                <p className="note-text"><strong>{f.name}</strong> ({f.type})</p>
                {f.fileURL && <p className="note-text">📎 <a href={f.fileURL} target="_blank" rel="noopener noreferrer">Download</a></p>}
                {f.createdAt?.toDate && <p className="note-date">📅 {new Date(f.createdAt.toDate()).toLocaleString()}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;