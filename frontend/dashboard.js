document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    if (!token) {
        alert("You must login first ❌");
        window.location.href = "login.html";
        return;
    }

    const usernameSpan = document.getElementById("username");
    const logoutBtn = document.getElementById("logout-btn");
    const habitList = document.querySelector(".habit-list");
    const addHabitBtn = document.getElementById("add-habit-btn");

    // Fetch user info
    fetch("http://localhost:3000/protected", {
        headers: { "Authorization": `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
        if (data.error) {
            localStorage.removeItem("token");
            window.location.href = "login.html";
        } else {
            usernameSpan.innerText = data.username;
        }
    });

    // Logout
    logoutBtn.addEventListener("click", () => {
        localStorage.removeItem("token");
        window.location.href = "login.html";
    });

    // Load habits
    async function loadHabits() {
        const res = await fetch("http://localhost:3000/habits", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();

        habitList.innerHTML = "";
        data.habits.forEach(habit => {
            const div = document.createElement("div");
            div.className = "habit-card";
            div.innerHTML = `
                <span>${habit.title}</span>
                <span>${habit.completed ? "✅" : "❌"}</span>
                <button class="toggle-btn">Toggle</button>
                <button class="delete-btn">Delete</button>
            `;
            habitList.appendChild(div);

            div.querySelector(".toggle-btn").addEventListener("click", async () => {
                const res = await fetch(`http://localhost:3000/habit/${habit._id}/toggle`, {
                    method: "PUT",
                    headers: { "Authorization": `Bearer ${token}` }
                });
                const data = await res.json();
                alert(data.message);
                loadHabits();
            });

            div.querySelector(".delete-btn").addEventListener("click", async () => {
                if (!confirm("Are you sure you want to delete this habit?")) return;
                const res = await fetch(`http://localhost:3000/habit/${habit._id}`, {
                    method: "DELETE",
                    headers: { "Authorization": `Bearer ${token}` }
                });
                const data = await res.json();
                alert(data.message);
                loadHabits();
            });
        });
    }

    loadHabits();

    // Add habit
    addHabitBtn.addEventListener("click", async () => {
        const habitTitle = prompt("Enter habit name:");
        if (!habitTitle) return;

        const res = await fetch("http://localhost:3000/habit", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ title: habitTitle })
        });
        const data = await res.json();
        alert(data.message);
        loadHabits();
    });
});