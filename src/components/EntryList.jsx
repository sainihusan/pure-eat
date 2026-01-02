import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  deleteDoc,
  doc,
  updateDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "../firebase";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import "./EntryList.css";

const EntryList = ({ name }) => {
  const [entries, setEntries] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({
    description: "",
    quantity: 1,
    pricePerItem: 0,
    date: "", // datetime-local input format
  });
  const [showDeleted, setShowDeleted] = useState(false);

  // State to store selected year and month (1-12)
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1); // JS months 0-11, so +1 here

  useEffect(() => {
    const q = query(collection(db, name), orderBy("timestamp", "asc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Filter by selected month/year and deleted status
      const filtered = data.filter((entry) => {
        const date = entry.timestamp?.toDate?.();
        if (!date) return false;

        const entryMonth = date.getMonth() + 1; // JS month 0-based
        const entryYear = date.getFullYear();

        const matchesMonthYear =
          entryMonth === selectedMonth && entryYear === selectedYear;

        if (showDeleted) {
          return matchesMonthYear && entry.deleted === true;
        } else {
          return matchesMonthYear && !entry.deleted;
        }
      });

      setEntries(filtered);
    });

    return () => unsub();
  }, [name, selectedYear, selectedMonth, showDeleted]);

  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate();
    return date.toLocaleDateString() + " " + date.toLocaleTimeString();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this entry?")) return;
    await updateDoc(doc(db, name, id), {
      deleted: true,
    });
  };

  const handleRestore = async (id) => {
    await updateDoc(doc(db, name, id), {
      deleted: false,
    });
  };

  const handlePermanentDelete = async (id) => {
    if (!window.confirm("Permanently delete this entry?")) return;
    await deleteDoc(doc(db, name, id));
  };

  const startEdit = (entry) => {
    const ts = entry.timestamp?.toDate ? entry.timestamp.toDate() : new Date();
    const isoString = ts.toISOString().slice(0, 16); // for datetime-local input

    setEditingId(entry.id);
    setEditData({
      description: entry.description,
      quantity: entry.quantity,
      pricePerItem:
        (entry.pricePerItem ?? entry.amount / entry.quantity) || 0,
      date: isoString,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({ description: "", quantity: 1, pricePerItem: 0, date: "" });
  };

  const saveEdit = async (id) => {
    if (!editData.description) {
      alert("Description cannot be empty");
      return;
    }

    const quantity = Number(editData.quantity);
    const pricePerItem = Number(editData.pricePerItem);

    if (isNaN(quantity) || quantity <= 0 || isNaN(pricePerItem)) {
      alert("Invalid quantity or price");
      return;
    }

    const updatedAmount = quantity * pricePerItem;

    // Convert date string to Firestore Timestamp
    let newTimestamp;
    try {
      newTimestamp = Timestamp.fromDate(new Date(editData.date));
    } catch {
      alert("Invalid date format");
      return;
    }

    await updateDoc(doc(db, name, id), {
      description: editData.description.toLowerCase(),
      quantity,
      pricePerItem,
      amount: updatedAmount,
      timestamp: newTimestamp,
    });

    cancelEdit();
  };

  const totalQuantity = entries.reduce((sum, e) => sum + e.quantity, 0);
  const totalAmount = entries.reduce((sum, e) => sum + e.amount, 0);

  const downloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(`${name.toUpperCase()}'s Expense Slip`, 14, 22);
    doc.text(`Month: ${selectedMonth}/${selectedYear}`, 14, 30);

    const headers = [
      ["#", "Description", "Quantity", "Price/Item (₹)", "Amount (₹)", "Date"],
    ];

    const data = entries.map((entry, index) => [
      index + 1,
      entry.description,
      entry.quantity,
      (entry.pricePerItem ?? entry.amount / entry.quantity).toFixed(2),
      entry.amount.toFixed(2),
      entry.timestamp?.toDate?.().toLocaleDateString() || "",
    ]);

    autoTable(doc, {
      startY: 35,
      head: headers,
      body: data,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [22, 160, 133] },
    });

    doc.text(
      `Total Items: ${totalQuantity} | Total Amount: ₹${totalAmount.toFixed(2)}`,
      14,
      doc.lastAutoTable.finalY + 10
    );

    doc.save(`${name}_expense_slip_${selectedMonth}_${selectedYear}.pdf`);
  };

  // Generate year options for dropdown (5 years before and after current year)
  const years = [];
  for (let y = today.getFullYear() - 5; y <= today.getFullYear() + 5; y++) {
    years.push(y);
  }

  return (
    <div style={{ marginTop: "2rem" }}>
      {/* Go Back button */}
      <button
        onClick={() => window.history.back()}
        style={{
          padding: "10px 20px",
          marginBottom: "1rem",
          marginRight: "10px",
          backgroundColor: "#6c757d",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer",
        }}
      >
        ← Go Back
      </button>

      <button
        onClick={downloadPDF}
        style={{
          padding: "10px 20px",
          marginBottom: "1rem",
          backgroundColor: "#007bff",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer",
        }}
      >
        📄 Download PDF Slip
      </button>

      <button
        onClick={() => setShowDeleted(!showDeleted)}
        style={{
          marginBottom: "1rem",
          backgroundColor: showDeleted ? "#28a745" : "#dc3545",
          color: "white",
          border: "none",
          borderRadius: "4px",
          padding: "10px 20px",
          cursor: "pointer",
          marginRight: "10px",
        }}
      >
        {showDeleted ? "Show Active Entries" : "Show Deleted Entries"}
      </button>

      {/* Month + Year selector */}
      <select
        value={selectedMonth}
        onChange={(e) => setSelectedMonth(Number(e.target.value))}
        style={{
          marginBottom: "1rem",
          padding: "8px",
          fontSize: "1rem",
          borderRadius: "4px",
          border: "1px solid #ccc",
          marginRight: "10px",
        }}
      >
        {[...Array(12)].map((_, i) => (
          <option key={i} value={i + 1}>
            {new Date(0, i).toLocaleString("default", { month: "long" })}
          </option>
        ))}
      </select>

      <select
        value={selectedYear}
        onChange={(e) => setSelectedYear(Number(e.target.value))}
        style={{
          marginBottom: "1rem",
          padding: "8px",
          fontSize: "1rem",
          borderRadius: "4px",
          border: "1px solid #ccc",
        }}
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>

      <table border="1" cellPadding="10" style={{ width: "100%" }}>
        <thead>
          <tr>
            <th>#</th>
            <th>Description</th>
            <th>Qty</th>
            <th>Price/Item</th>
            <th>Amount</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <tr key={entry.id}>
              <td>{i + 1}</td>
              <td>
                {editingId === entry.id && !showDeleted ? (
                  <input
                    value={editData.description}
                    onChange={(e) =>
                      setEditData({ ...editData, description: e.target.value })
                    }
                  />
                ) : (
                  entry.description
                )}
              </td>
              <td>
                {editingId === entry.id && !showDeleted ? (
                  <input
                    type="number"
                    value={editData.quantity}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        quantity: Number(e.target.value),
                      })
                    }
                  />
                ) : (
                  entry.quantity
                )}
              </td>
              <td>
                {editingId === entry.id && !showDeleted ? (
                  <input
                    type="number"
                    step="0.01"
                    value={editData.pricePerItem}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        pricePerItem: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                ) : (
                  `₹${(
                    entry.pricePerItem ?? entry.amount / entry.quantity
                  ).toFixed(2)}`
                )}
              </td>
              <td>₹{entry.amount.toFixed(2)}</td>
              <td>
                {editingId === entry.id && !showDeleted ? (
                  <input
                    type="datetime-local"
                    value={editData.date}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        date: e.target.value,
                      })
                    }
                  />
                ) : (
                  formatDate(entry.timestamp)
                )}
              </td>
              <td>
                {showDeleted ? (
                  <>
                    <button
                      onClick={() => handleRestore(entry.id)}
                      title="Restore entry"
                      style={{ cursor: "pointer", color: "green" }}
                    >
                      ♻️ Restore
                    </button>
                    <button
                      onClick={() => handlePermanentDelete(entry.id)}
                      title="Permanently Delete"
                      style={{
                        cursor: "pointer",
                        color: "red",
                        marginLeft: "5px",
                      }}
                    >
                      ❌ Delete Forever
                    </button>
                  </>
                ) : editingId === entry.id ? (
                  <>
                    <button onClick={() => saveEdit(entry.id)}>💾</button>
                    <button onClick={cancelEdit}>❌</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => startEdit(entry)}>✏️</button>
                    <button onClick={() => handleDelete(entry.id)}>🗑️</button>
                  </>
                )}
              </td>
            </tr>
          ))}

          {entries.length > 0 && (
            <tr style={{ fontWeight: "bold", backgroundColor: "#e6f7ff" }}>
              <td colSpan="2">Total</td>
              <td>{totalQuantity}</td>
              <td>-</td>
              <td>₹{totalAmount.toFixed(2)}</td>
              <td>{entries.length} item(s)</td>
              <td></td>
            </tr>
          )}
        </tbody>
      </table>

      {entries.length === 0 && (
        <p>{showDeleted ? "No deleted entries." : "No entries for this month."}</p>
      )}
    </div>
  );
};

export default EntryList;
