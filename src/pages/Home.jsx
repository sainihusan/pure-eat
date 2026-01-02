// src/pages/Home.jsx
import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  deleteDoc,
  doc,
  addDoc,
  query,
  getDocs,
  Timestamp,
} from "firebase/firestore";
import { Link } from "react-router-dom";
import InputForm from "../components/InputForm";
import { db } from "../firebase";
import "./Home.css";

const Home = () => {
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [mealCounts, setMealCounts] = useState({});
  const [mealAmounts, setMealAmounts] = useState({});

  // Default prices for each meal
  const mealPrices = {
    breakfast: 60,
    lunch: 75,
    dinner: 70,
  };

  // Real-time listener for users
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "users"), (snapshot) => {
      const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setUsers(data);

      // Update meal counts and amounts
      data.forEach(async (user) => {
        const q = query(collection(db, user.id));
        const docs = await getDocs(q);
        const counts = { breakfast: 0, lunch: 0, dinner: 0 };
        const amounts = { breakfast: 0, lunch: 0, dinner: 0 };
        docs.forEach((doc) => {
          const entry = doc.data();
          const desc = entry.description?.toLowerCase();
          if (desc === "breakfast") {
            counts.breakfast += entry.quantity ?? 1;
            amounts.breakfast += entry.amount ?? 0;
          }
          if (desc === "lunch") {
            counts.lunch += entry.quantity ?? 1;
            amounts.lunch += entry.amount ?? 0;
          }
          if (desc === "dinner") {
            counts.dinner += entry.quantity ?? 1;
            amounts.dinner += entry.amount ?? 0;
          }
        });
        setMealCounts((prev) => ({ ...prev, [user.id]: counts }));
        setMealAmounts((prev) => ({ ...prev, [user.id]: amounts }));
      });
    });
    return () => unsub();
  }, []);

  // Delete user
  const handleDeleteUser = async (username) => {
    if (!window.confirm(`Delete user ${username} and all entries?`)) return;
    const q = query(collection(db, username));
    const docs = await getDocs(q);
    docs.forEach(async (docSnap) => {
      await deleteDoc(doc(db, username, docSnap.id));
    });
    await deleteDoc(doc(db, "users", username));
  };

  // ✅ Add meal with quantity + custom price prompt
  const handleAddMeal = async (username, mealType) => {
    try {
      // Ask for quantity
      const quantityStr = prompt(`How many ${mealType} for ${username}?`, "1");
      if (!quantityStr) return;
      const quantity = parseInt(quantityStr);
      if (isNaN(quantity) || quantity <= 0) {
        alert("❌ Invalid quantity entered");
        return;
      }

      // Ask for price per meal
      const priceStr = prompt(
        `Enter price per ${mealType} for ${username}:`,
        mealPrices[mealType].toString()
      );
      if (!priceStr) return;
      const price = parseFloat(priceStr);
      if (isNaN(price) || price <= 0) {
        alert("❌ Invalid price entered");
        return;
      }

      const amount = price * quantity;

      // Save entry in Firestore
      await addDoc(collection(db, username), {
        description: mealType,
        quantity,
        pricePerItem: price,
        amount,
        deleted: false,
        timestamp: Timestamp.now(),
      });

      // Update locally for instant UI feedback
      setMealCounts((prev) => {
        const prevCounts = prev[username] || {
          breakfast: 0,
          lunch: 0,
          dinner: 0,
        };
        return {
          ...prev,
          [username]: {
            ...prevCounts,
            [mealType]: prevCounts[mealType] + quantity,
          },
        };
      });

      setMealAmounts((prev) => {
        const prevAmounts = prev[username] || {
          breakfast: 0,
          lunch: 0,
          dinner: 0,
        };
        return {
          ...prev,
          [username]: {
            ...prevAmounts,
            [mealType]: prevAmounts[mealType] + amount,
          },
        };
      });

      console.log(
        `✅ Added ${quantity} ${mealType} (₹${amount}) for ${username}`
      );
    } catch (err) {
      console.error("❌ Failed to add meal entry:", err);
    }
  };

  // Filter users
  const filteredUsers = users.filter((u) =>
    u.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="home-container">
      <header className="home-header">
        <h1>🍽️ Expense Tracker</h1>
        <p>Track your daily meals and payments</p>
      </header>

      <section className="input-section">
        <InputForm />
      </section>

      <section className="search-section">
        <input
          type="text"
          placeholder="Search users..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="user-search-input"
        />
      </section>

      <section className="users-section">
        <h2>Users</h2>
        {filteredUsers.length === 0 ? (
          <p className="no-users">No matching users found.</p>
        ) : (
          <ul className="user-list">
            {filteredUsers.map((user) => (
              <li key={user.id} className="user-item">
                <div className="user-header">
                  <Link to={`/user/${user.id}`} className="user-link">
                    {user.id.toUpperCase()}
                  </Link>
                  <button
                    className="user-delete-btn"
                    onClick={() => handleDeleteUser(user.id)}
                    title="Delete user and all entries"
                  >
                    🗑️
                  </button>
                </div>

                <div className="meal-buttons">
                  <button
                    className="meal-btn breakfast"
                    onClick={() => handleAddMeal(user.id, "breakfast")}
                  >
                    🍳 Breakfast ({mealCounts[user.id]?.breakfast || 0}) - ₹
                    {(mealAmounts[user.id]?.breakfast || 0).toFixed(2)}
                  </button>
                  <button
                    className="meal-btn lunch"
                    onClick={() => handleAddMeal(user.id, "lunch")}
                  >
                    🍱 Lunch ({mealCounts[user.id]?.lunch || 0}) - ₹
                    {(mealAmounts[user.id]?.lunch || 0).toFixed(2)}
                  </button>
                  <button
                    className="meal-btn dinner"
                    onClick={() => handleAddMeal(user.id, "dinner")}
                  >
                    🍛 Dinner ({mealCounts[user.id]?.dinner || 0}) - ₹
                    {(mealAmounts[user.id]?.dinner || 0).toFixed(2)}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default Home;
