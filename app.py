"""
Portfolio Builder – Flask Backend (MySQL Version)
"""

from flask import Flask, render_template, request, jsonify, send_file, send_from_directory
import json, os, re, uuid, base64, smtplib, hashlib
import mysql.connector
import urllib.parse
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from werkzeug.utils import secure_filename

# Load .env so MAIL_* can be set for contact form emails
try:
    from dotenv import load_dotenv
    _env_path = os.path.join(os.path.abspath(os.path.dirname(__file__)), ".env")
    load_dotenv(_env_path)
except ImportError:
    pass

app = Flask(__name__)
app.secret_key = "portfolio-builder-secret"

# ─────────────────────────────────────────────────────────────
# Folders
# ─────────────────────────────────────────────────────────────

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

GENERATED_DIR = os.path.join(BASE_DIR, "generated")
IMAGE_DIR = os.path.join(BASE_DIR, "images")

os.makedirs(GENERATED_DIR, exist_ok=True)
os.makedirs(IMAGE_DIR, exist_ok=True)

# ─────────────────────────────────────────────────────────────
# Upload config
# ─────────────────────────────────────────────────────────────

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

# ─────────────────────────────────────────────────────────────
# MySQL Config
# ─────────────────────────────────────────────────────────────

DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "charu",   # 🔴 change if needed
    "database": "charukash"
}

def get_db():
    return mysql.connector.connect(**DB_CONFIG)

def generate_unique_username(base_username):
    conn = get_db()
    cursor = conn.cursor()

    username = base_username
    counter = 1

    while True:
        cursor.execute("""
            SELECT id FROM portfolios
            WHERE LOWER(REGEXP_REPLACE(name, '[^a-z0-9]', '')) = %s
            LIMIT 1
        """, (username,))
        
        exists = cursor.fetchone()

        if not exists:
            break

        username = f"{base_username}{counter}"
        counter += 1

    cursor.close()
    conn.close()
    return username

# ─────────────────────────────────────────────────────────────
# Database Init
# ─────────────────────────────────────────────────────────────

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS portfolios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            token VARCHAR(64) UNIQUE NOT NULL,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255),
            image_path VARCHAR(255),
            created_at DATETIME NOT NULL,
            portfolio_json LONGTEXT NOT NULL
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INT AUTO_INCREMENT PRIMARY KEY,
            portfolio_token VARCHAR(64) NOT NULL,
            sender_name VARCHAR(255) NOT NULL,
            sender_email VARCHAR(255) NOT NULL,
            owner_email VARCHAR(255) NOT NULL,
            subject VARCHAR(500),
            message TEXT NOT NULL,
            created_at DATETIME NOT NULL
        )
    """)

    conn.commit()
    cursor.close()
    conn.close()

# ─────────────────────────────────────────────────────────────
# Save Portfolio
# ─────────────────────────────────────────────────────────────

def save_portfolio_to_db(token, name, email, portfolio_json, image_path=None):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute(
        """
        INSERT INTO portfolios
        (token, name, email, image_path, created_at, portfolio_json)
        VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (
            token,
            name,
            email or "",
            image_path,
            datetime.utcnow(),
            json.dumps(portfolio_json),
        ),
    )

    conn.commit()
    cursor.close()
    conn.close()

def get_portfolio_by_token(token):
    """Return (email, name) for portfolio owner or (None, None) if not found."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT email, name FROM portfolios WHERE token = %s LIMIT 1",
        (token,),
    )
    row = cursor.fetchone()
    cursor.close()
    conn.close()
    return (row[0], row[1]) if row else (None, None)


def get_portfolio_full(token):
    """Return (name, email, image_path, portfolio_json) or None if not found."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT name, email, image_path, portfolio_json FROM portfolios WHERE token = %s LIMIT 1",
        (token,),
    )
    row = cursor.fetchone()
    cursor.close()
    conn.close()
    if not row:
        return None
    return (row[0], row[1], row[2], json.loads(row[3]) if isinstance(row[3], str) else row[3])


def update_portfolio_name_in_db(token, new_name):
    """Update portfolio name in DB. Returns True on success."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE portfolios SET name = %s WHERE token = %s", (new_name.strip(), token))
    conn.commit()
    n = cursor.rowcount
    cursor.close()
    conn.close()
    return n > 0


def save_contact_message(portfolio_token, sender_name, sender_email, owner_email, subject, message_body):
    """Store contact form submission in DB."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO contact_messages
        (portfolio_token, sender_name, sender_email, owner_email, subject, message, created_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (portfolio_token, sender_name, sender_email, owner_email, subject or "", message_body, datetime.utcnow()),
    )
    conn.commit()
    cursor.close()
    conn.close()

def send_contact_email(to_email, owner_name, sender_name, sender_email, subject, message_body):
    """Send email to portfolio owner. Returns (True, None) on success, (False, error_msg) on failure."""
    smtp_host = os.environ.get("MAIL_SERVER", "smtp.gmail.com")
    smtp_port = int(os.environ.get("MAIL_PORT", "587"))
    use_tls = os.environ.get("MAIL_USE_TLS", "true").lower() in ("1", "true", "yes")
    username = os.environ.get("MAIL_USERNAME", "")
    password = os.environ.get("MAIL_PASSWORD", "")
    from_addr = os.environ.get("MAIL_DEFAULT_SENDER", username or sender_email)
    if not username or not password:
        return False, "Email is not configured. Set MAIL_USERNAME and MAIL_PASSWORD."
    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"[Portfolio] {subject or 'Contact form message'}"
    msg["From"] = from_addr
    msg["To"] = to_email
    msg["Reply-To"] = sender_email
    text = f"New message from your portfolio contact form\n\nFrom: {sender_name} <{sender_email}>\nSubject: {subject or '(no subject)'}\n\n{message_body}"
    msg.attach(MIMEText(text, "plain"))
    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            if use_tls:
                server.starttls()
            server.login(username, password)
            server.sendmail(from_addr, [to_email], msg.as_string())
        return True, None
    except Exception as e:
        return False, str(e)

# ─────────────────────────────────────────────────────────────
# Pages
# ─────────────────────────────────────────────────────────────

@app.route("/")
def home():
    return render_template("home.html")
@app.route("/builder")
def index():
    return render_template("builder.html")


@app.route("/preview")
def preview():
    token = request.args.get("token", "")
    return render_template("preview.html", token=token)


@app.route("/image/<path:filename>")
def serve_image(filename):
    """Serve uploaded images from portfolio/image folder."""
    return send_from_directory(IMAGE_DIR, filename)

# ─────────────────────────────────────────────────────────────
# Contact form – send message to portfolio owner by email
# ─────────────────────────────────────────────────────────────



@app.route("/api/contact/<token>", methods=["POST"])
def contact_portfolio_owner(token):
    # ✅ Validate token (32 hex)
    if not re.fullmatch(r"[0-9a-f]{32}", token):
        return jsonify({"success": False, "message": "Invalid portfolio."}), 400

    # ✅ Get portfolio owner details
    owner_email, owner_name = get_portfolio_by_token(token)
    if not owner_email or not owner_email.strip():
        return jsonify({
            "success": False,
            "message": "This portfolio has no contact email set."
        }), 400

    # ✅ Get request data
    data = request.get_json(silent=True) or request.form
    sender_name = (data.get("name") or data.get("sender_name") or "").strip()
    sender_email = (data.get("email") or data.get("sender_email") or "").strip()
    subject = (data.get("subject") or "").strip() or "Message from portfolio"
    message_body = (data.get("message") or data.get("body") or "").strip()

    # ✅ Validation
    if not sender_name:
        return jsonify({"success": False, "message": "Your name is required."}), 400
    if not sender_email:
        return jsonify({"success": False, "message": "Your email is required."}), 400
    if not message_body:
        return jsonify({"success": False, "message": "Message is required."}), 400

    # ✅ Save message in DB (your existing feature)
    save_contact_message(
        token,
        sender_name,
        sender_email,
        owner_email,
        subject,
        message_body
    )

    # 🔥 Build Gmail compose link (FORCE Gmail)
    subject_encoded = urllib.parse.quote(subject)

    body_text = (
        f"{message_body}\n\n"
        f"From: {sender_name} ({sender_email})"
    )
    body_encoded = urllib.parse.quote(body_text)
    email_encoded = urllib.parse.quote(owner_email)

    # 🔥 Build Gmail compose link (FORCE Gmail)
    subject_encoded = urllib.parse.quote(subject, safe="")
    email_encoded = urllib.parse.quote(owner_email, safe="")

    body_text = (
       f"{message_body}\n\n"
       f"From: {sender_name} ({sender_email})"
    )
    body_encoded = urllib.parse.quote(body_text, safe="")

    gmail_link = (
        "https://mail.google.com/mail/?view=cm&fs=1"
        f"&to={email_encoded}"
        f"&su={subject_encoded}"
        f"&body={body_encoded}"
        )

    # ✅ Send to frontend
    return jsonify({
        "success": True,
        "gmail": gmail_link,
        "message": "Opening Gmail compose..."
    })

# ─────────────────────────────────────────────────────────────
# Generate Portfolio (MAIN)
# ─────────────────────────────────────────────────────────────

@app.route("/api/generate", methods=["POST"])
def generate():

    # ✅ Support both JSON and form-data
    if request.content_type and "multipart/form-data" in request.content_type:
        data_json = request.form.get("data")
        if not data_json:
            return jsonify({"success": False, "message": "No data provided."}), 400
        data = json.loads(data_json)
    else:
        data = request.get_json(force=True)

    if not data:
        return jsonify({"success": False, "message": "No data provided."}), 400

    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"success": False, "message": "Name is required."}), 400

    token =  uuid.uuid4().hex

    # ✅ Create username slug from name
    base_username = re.sub(r"[^a-z0-9]", "", name.lower())
    if not base_username:
        base_username = "user"

    username = generate_unique_username(base_username)

    # ─────────────────────────────────────────
    # IMAGE UPLOAD – save to portfolio/image folder
    # ─────────────────────────────────────────

    image_path_db = None
    data = dict(data)

    def save_photo_once(raw_bytes, ext):
        """Save image by content hash so the same photo is stored only once."""
        content_hash = hashlib.sha256(raw_bytes).hexdigest()[:16]
        unique_name = f"{content_hash}.{ext}"
        save_path = os.path.join(IMAGE_DIR, unique_name)
        if not os.path.exists(save_path):
            with open(save_path, "wb") as f:
                f.write(raw_bytes)
        return f"/image/{unique_name}"

    if "photo" in request.files:
        file = request.files["photo"]
        if file and file.filename and allowed_file(file.filename):
            raw = file.read()
            ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "jpg"
            if ext not in ALLOWED_EXTENSIONS:
                ext = "jpg"
            image_path_db = save_photo_once(raw, ext)
            data["photo"] = image_path_db
    elif data.get("photo") and isinstance(data["photo"], str) and data["photo"].strip().startswith("data:image/"):
        try:
            photo_str = data["photo"].strip()
            if "," in photo_str:
                header, b64 = photo_str.split(",", 1)
            else:
                header, b64 = "image/png", photo_str
            ext = "png"
            if "jpeg" in header or "jpg" in header:
                ext = "jpg"
            elif "gif" in header:
                ext = "gif"
            elif "webp" in header:
                ext = "webp"
            b64_clean = b64.replace("\n", "").replace(" ", "").strip()
            raw = base64.b64decode(b64_clean)
            image_path_db = save_photo_once(raw, ext)
            data["photo"] = image_path_db
        except Exception as e:
            app.logger.warning("Could not save profile photo to image folder: %s", e)

    # ─────────────────────────────────────────
    # Generate HTML
    # ─────────────────────────────────────────

    html = render_template(
        "portfolio_output.html",
        d=data,
        token=token,   # ⭐ IMPORTANT
        profile_image=image_path_db,
        generated=datetime.now().strftime("%B %d, %Y"),
    )

    filepath = os.path.join(GENERATED_DIR, f"{token}.html")
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(html)

    email = (data.get("email") or "").strip()

    save_portfolio_to_db(token, name, email, data, image_path_db)

    return jsonify({
        "success": True,
        "token": token,
        "username": username,
        "name": name
    }) 

# ─────────────────────────────────────────────────────────────
# Preview Data
# ─────────────────────────────────────────────────────────────

@app.route("/api/preview-data/<token>")
def preview_data(token):
    if not re.fullmatch(r"[0-9a-f]{32}", token):
        return "Invalid token", 400

    filepath = os.path.join(GENERATED_DIR, f"{token}.html")
    if not os.path.exists(filepath):
        return "Not found", 404

    return send_file(filepath, mimetype="text/html")

# ─────────────────────────────────────────────────────────────
# Download Portfolio
# ─────────────────────────────────────────────────────────────

@app.route("/api/download/<token>")
def download(token):
    if not re.fullmatch(r"[0-9a-f]{32}", token):
        return "Invalid token", 400

    filepath = os.path.join(GENERATED_DIR, f"{token}.html")
    if not os.path.exists(filepath):
        return "File not found", 404

    return send_file(filepath, as_attachment=True, download_name="my-portfolio.html")


# ─────────────────────────────────────────────────────────────
# Rename portfolio (update DB + re-generate HTML so page shows new name)
# ─────────────────────────────────────────────────────────────

@app.route("/api/portfolio/<token>/rename", methods=["POST", "PATCH"])
def rename_portfolio(token):
    if not re.fullmatch(r"[0-9a-f]{32}", token):
        return jsonify({"success": False, "message": "Invalid token."}), 400

    data = request.get_json(silent=True) or {}
    new_name = (data.get("name") or data.get("new_name") or "").strip()
    if not new_name:
        return jsonify({"success": False, "message": "Name is required."}), 400

    row = get_portfolio_full(token)
    if not row:
        return jsonify({"success": False, "message": "Portfolio not found."}), 404

    old_name, email, image_path, portfolio_json = row
    portfolio_json = dict(portfolio_json)
    portfolio_json["name"] = new_name

    update_portfolio_name_in_db(token, new_name)

    html = render_template(
        "portfolio_output.html",
        d=data,
        token=token,   # ⭐ IMPORTANT
        profile_image=image_path_db,
        generated=datetime.now().strftime("%B %d, %Y"),
    )
    filepath = os.path.join(GENERATED_DIR, f"{token}.html")
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(html)

    return jsonify({"success": True, "name": new_name})


# ─────────────────────────────────────────────────────────────
# View Portfolio by token (internal use)
# ─────────────────────────────────────────────────────────────
@app.route("/portfolio/<token>")
def view_portfolio(token):
    # validate token
    if not re.fullmatch(r"[0-9a-f]{32}", token):
        return "Invalid portfolio link", 400

    filepath = os.path.join(GENERATED_DIR, f"{token}.html")
    if not os.path.exists(filepath):
        return "Portfolio not found", 404

    return send_file(filepath, mimetype="text/html")


# ─────────────────────────────────────────────────────────────
# Public profile by username (CLEAN URL)
# Example: /charukash
# ─────────────────────────────────────────────────────────────
@app.route("/<username>")
def public_profile(username):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT token FROM portfolios
        WHERE LOWER(REGEXP_REPLACE(name, '[^a-z0-9]', '')) = %s
        ORDER BY id DESC LIMIT 1
    """, (username.lower(),))

    row = cursor.fetchone()
    cursor.close()
    conn.close()

    if not row:
        return "Profile not found", 404

    token = row[0]
    return view_portfolio(token)
# ─────────────────────────────────────────────────────────────
# Run
# ─────────────────────────────────────────────────────────────

if __name__ == "__main__":
    init_db()
    print("\nPortfolio Builder running at http://127.0.0.1:5000")
    print("Uploaded photos are saved to:", IMAGE_DIR)
    if not os.environ.get("MAIL_USERNAME") or not os.environ.get("MAIL_PASSWORD"):
        print("Contact form: set MAIL_USERNAME and MAIL_PASSWORD (and optionally MAIL_SERVER, MAIL_PORT) to send messages to portfolio owners.\n")
    else:
        print("Contact form: email is configured.\n")
    app.run(debug=True, port=5000)