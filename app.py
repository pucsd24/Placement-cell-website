from flask import Flask, render_template, request, jsonify, session
import sqlite3

app = Flask(__name__)
app.secret_key = "your_secret_key_here"  

@app.route("/")
def home():
    return render_template("login.html")

@app.route("/dashboard")
def dashboard():
    return render_template("index.html")

def get_db_connection():
    conn = sqlite3.connect("users.db")
    conn.row_factory = sqlite3.Row
    return conn

conn = get_db_connection()
cursor = conn.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS leaders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    rollno TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
)
""")

cursor.execute("""
CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    rollno TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    leader_name TEXT NOT NULL,
    github TEXT,
    leetcode TEXT,
    hackerrank TEXT
)
""")

cursor.execute("""
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_rollno TEXT NOT NULL,
    leader_name TEXT NOT NULL,
    title TEXT NOT NULL,
    detail TEXT NOT NULL,
    link TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
""")

conn.commit()
conn.close()

@app.route("/signup", methods=["POST"])
def signup():
    data = request.json
    name     = data["name"]
    rollno   = data["rollno"]
    password = data["password"]
    role     = data["role"]

    conn   = get_db_connection()
    cursor = conn.cursor()

    try:
        if role == "leader":
            cursor.execute("""
                INSERT INTO leaders (name, rollno, password)
                VALUES (?, ?, ?)
            """, (name, rollno, password))

        elif role == "member":
            leader_name = data["leader_name"]
            github      = data.get("github", "")
            leetcode    = data.get("leetcode", "")
            hackerrank  = data.get("hackerrank", "")

            cursor.execute("""
                INSERT INTO members
                (name, rollno, password, leader_name, github, leetcode, hackerrank)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (name, rollno, password, leader_name, github, leetcode, hackerrank))

        conn.commit()
        return jsonify({"message": f"{role} account created"})

    except sqlite3.IntegrityError:
        return jsonify({"message": "Roll number already exists"}), 400

    finally:
        conn.close()

@app.route("/login", methods=["POST"])
def login():
    data     = request.json
    rollno   = data["rollno"]
    password = data["password"]

    conn   = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM leaders WHERE rollno=? AND password=?", (rollno, password))
    leader = cursor.fetchone()

    cursor.execute("SELECT * FROM members WHERE rollno=? AND password=?", (rollno, password))
    member = cursor.fetchone()

    conn.close()

    if leader:
        session["rollno"]      = rollno
        session["role"]        = "leader"
        session["name"]        = leader["name"]
        session["leader_name"] = leader["name"]
        return jsonify({
            "success": True,
            "message": "Leader login successful",
            "role": "leader",
            "name": leader["name"],
            "rollno": rollno
        })

    elif member:
        session["rollno"]      = rollno
        session["role"]        = "member"
        session["name"]        = member["name"]
        session["leader_name"] = member["leader_name"]
        return jsonify({
            "success": True,
            "message": "Member login successful",
            "role": "member",
            "name": member["name"],
            "rollno": rollno,
            "leader_name": member["leader_name"]
        })

    else:
        return jsonify({"success": False, "message": "Invalid credentials"}), 401

@app.route("/api/leaders")
def get_leaders():
    conn   = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT name, rollno FROM leaders")
    leaders = cursor.fetchall()
    conn.close()
    return jsonify([{"name": l["name"], "rollno": l["rollno"]} for l in leaders])

@app.route("/api/members/<leader_name>")
def get_members(leader_name):
    conn   = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM members WHERE leader_name=?", (leader_name,))
    members = cursor.fetchall()
    conn.close()
    return jsonify([{
        "name":        m["name"],
        "rollno":      m["rollno"],
        "leader_name": m["leader_name"],
        "github":      m["github"],
        "leetcode":    m["leetcode"],
        "hackerrank":  m["hackerrank"]
    } for m in members])

@app.route("/api/projects/<rollno>")
def get_projects(rollno):
    conn   = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM projects WHERE member_rollno=? ORDER BY id DESC
    """, (rollno,))
    projects = cursor.fetchall()
    conn.close()
    return jsonify([{
        "id":     p["id"],
        "title":  p["title"],
        "detail": p["detail"],
        "link":   p["link"]
    } for p in projects])

@app.route("/save_project", methods=["POST"])
def save_project():
    data   = request.json
    conn   = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO projects (member_rollno, leader_name, title, detail, link)
        VALUES (?, ?, ?, ?, ?)
    """, (
        data["member_rollno"],
        data["leader_name"],
        data["title"],
        data["detail"],
        data["link"]
    ))
    new_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return jsonify({"success": True, "message": "Project saved successfully", "id": new_id})

@app.route("/update_project/<int:project_id>", methods=["PUT"])
def update_project(project_id):
    data   = request.json
    conn   = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM projects WHERE id=?", (project_id,))
    project = cursor.fetchone()

    if not project:
        conn.close()
        return jsonify({"success": False, "message": "Project not found"}), 404

    cursor.execute("""
        UPDATE projects SET title=?, detail=?, link=? WHERE id=?
    """, (data["title"], data["detail"], data["link"], project_id))

    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Project updated successfully"})

@app.route("/delete_project/<int:project_id>", methods=["DELETE"])
def delete_project_api(project_id):
    conn   = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM projects WHERE id=?", (project_id,))
    project = cursor.fetchone()

    if not project:
        conn.close()
        return jsonify({"success": False, "message": "Project not found"}), 404

    cursor.execute("DELETE FROM projects WHERE id=?", (project_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Project deleted successfully"})

@app.route("/api/leader_projects/<leader_name>")
def get_leader_projects(leader_name):
    conn   = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM projects WHERE leader_name=? ORDER BY id DESC", (leader_name,))
    projects = cursor.fetchall()
    conn.close()
    return jsonify([{
        "id":           p["id"],
        "member_rollno": p["member_rollno"],
        "title":        p["title"],
        "detail":       p["detail"],
        "link":         p["link"]
    } for p in projects])


if __name__ == "__main__":
    app.run(debug=True, port=5001)