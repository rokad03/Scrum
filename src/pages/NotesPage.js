// pages/NotesPage.js
import React, { useEffect, useState } from "react";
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
import { db } from "../firebase";

const draftState = {};

function NotesPage({ noteType }) {
  const [searchTerm, setSearchTerm] = useState("");

  const [notes, setNotes] = useState([]);
  const [name, setName] = useState(() => draftState[noteType]?.name || "");
  const [heading, setHeading] = useState(
    () => draftState[noteType]?.heading || ""
  );
  const [editId, setEditId] = useState(null);
  const [replyMap, setReplyMap] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const notesPerPage = 5;
  const notesRef = collection(db, "notes");
  const [note, setNote] = useState(() => draftState[noteType]?.note || "");
  const [editMap, setEditMap] = useState({});

  useEffect(() => {
    const q = query(notesRef, orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const filtered = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .filter((n) => n.type === noteType);
      setNotes(filtered);
    });
    return () => unsubscribe();
  }, [noteType]);

  useEffect(() => {
    return () => {
      draftState[noteType] = { name, heading, note };
    };
  }, [noteType, name, heading, note]);

  const addNote = async () => {
    if (!note.trim()) return alert("Note text is required");

    await addDoc(notesRef, {
      name,
      heading,
      text: note,
      type: noteType,
      createdAt: serverTimestamp(),
      replies: [],
    });

    setName("");
    setHeading("");
    setNote("");
    draftState[noteType] = { name: "", heading: "", note: "" };
  };

  const updateNote = async (id) => {
    const updatedText = editMap[id];
    if (!updatedText.trim()) return;

    await updateDoc(doc(db, "notes", id), {
      name,
      text: updatedText + " (edited)",
    });

    setEditMap((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const deleteNote = async (id) => {
    await deleteDoc(doc(db, "notes", id));
  };

  const handleReply = async (noteId) => {
    const replyText = replyMap[noteId]?.trim();
    if (!replyText) return;
    const original = notes.find((n) => n.id === noteId);
    const updatedReplies = [
      ...(original.replies || []),
      {
        name,
        text: replyText,
        timestamp: new Date().toISOString(),
      },
    ];
    await updateDoc(doc(db, "notes", noteId), { replies: updatedReplies });
    setReplyMap((prev) => ({ ...prev, [noteId]: "" }));
  };
  const filteredNotes = notes.filter((n) => {
    const t = searchTerm.toLowerCase();
    return (
      n.name?.toLowerCase().includes(t) ||
      n.heading?.toLowerCase().includes(t) ||
      n.text?.toLowerCase().includes(t) ||
      n.replies?.some((r) => r.text.toLowerCase().includes(t))
    );
  });

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginBottom: "1rem",
        }}
      >
        <input
          style={{
            width: "180px",
            padding: "6px 10px",
            fontSize: "14px",
            borderRadius: "6px",
            border: "1px solid #ccc",
          }}
          type="text"
          placeholder="Search by Date and keyword.."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value.toLowerCase())}
        />
      </div>
      <h1
        className="heading"
        style={{ textTransform: "capitalize", marginBottom: "1rem" }}
      >
        🗂️ {noteType} Notes
      </h1>

      <input
        className="note-input"
        type="text"
        placeholder="Your Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        className="note-input"
        type="text"
        placeholder="Heading (bold text)"
        value={heading}
        onChange={(e) => setHeading(e.target.value)}
      />

      <textarea
        className="note-input"
        rows={5}
        placeholder="Write your note here..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />

      <button className="add-button" onClick={addNote}>
        ➕ Add {noteType} Note
      </button>

      <div className="note-list">
        {filteredNotes
          .slice((currentPage - 1) * notesPerPage, currentPage * notesPerPage)
          .map((n) => (
            <div key={n.id} className="note-item">
              <div className="note-text-container">
                <p className="note-text">
                  <strong>{n.name}</strong> ({n.type})
                </p>
                {n.heading && (
                  <p className="note-text">
                    <strong>{n.heading}</strong>
                  </p>
                )}
                {editMap[n.id] !== undefined ? (
                  <>
                    <textarea
                      className="note-input"
                      rows={4}
                      value={editMap[n.id]}
                      onChange={(e) =>
                        setEditMap({ ...editMap, [n.id]: e.target.value })
                      }
                    />
                    <button
                      className="add-button"
                      onClick={() => updateNote(n.id)}
                    >
                      💾 Save
                    </button>
                  </>
                ) : (
                  <p className="note-text">{n.text}</p>
                )}
                {n.createdAt?.toDate ? (
                  <p className="note-date">
                    📅 {new Date(n.createdAt.toDate()).toLocaleString()}
                  </p>
                ) : (
                  <p className="note-date">📅 Unknown date</p>
                )}
                {n.replies?.length > 0 && (
                  <div className="reply-section">
                    <p>
                      <strong>💬 Replies:</strong>
                    </p>
                    {n.replies.map((r, i) => (
                      <p key={i} className="reply-item">
                        👉 {r.text} <br />
                        <small style={{ color: "#666" }}>
                          📅 {new Date(r.timestamp).toLocaleString()}
                        </small>
                      </p>
                    ))}
                  </div>
                )}
              </div>
              <div className="note-buttons">
                <button
                  className="edit-button"
                  onClick={() =>
                    setEditMap({
                      ...editMap,
                      [n.id]: n.text.replace(" (edited)", ""),
                    })
                  }
                >
                  ✏️ Edit
                </button>
                <button
                  className="delete-button"
                  onClick={() => deleteNote(n.id)}
                >
                  🗑️ Delete
                </button>
              </div>
              <div className="reply-box">
                <input
                  className="note-input"
                  type="text"
                  placeholder="Reply to this note..."
                  value={replyMap[n.id] || ""}
                  onChange={(e) =>
                    setReplyMap({ ...replyMap, [n.id]: e.target.value })
                  }
                />
                <button
                  className="add-button"
                  onClick={() => handleReply(n.id)}
                >
                  💬 Reply
                </button>
              </div>
            </div>
          ))}
      </div>

      <div className="pagination">
        <button
          onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
          disabled={currentPage === 1}
        >
          ⬅️ Prev
        </button>
        <span style={{ margin: "0 1rem" }}>Page {currentPage}</span>
        <button
          onClick={() =>
            setCurrentPage((p) =>
              p < Math.ceil(notes.length / notesPerPage) ? p + 1 : p
            )
          }
          disabled={currentPage >= Math.ceil(notes.length / notesPerPage)}
        >
          Next ➡️
        </button>
      </div>
    </div>
  );
}

export default NotesPage;
