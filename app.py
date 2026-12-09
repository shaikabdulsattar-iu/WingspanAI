"""WingspanAI backend (Python + Flask + MongoDB).
Same API as before, so public/api.js works unchanged."""
import os
import datetime
from functools import wraps

import bcrypt
import jwt
from bson import ObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError

load_dotenv()
MONGO_URI = os.environ.get("MONGO_URI")
JWT_SECRET = os.environ.get("JWT_SECRET")
if not MONGO_URI or not JWT_SECRET:
    raise SystemExit("Set MONGO_URI and JWT_SECRET in the .env file")

db = MongoClient(MONGO_URI)["wingspanai"]
db.users.create_index("email", unique=True)
db.applications.create_index([("user", 1), ("job", 1)], unique=True)

ROLES = {"student", "developer", "company", "recruiter"}
app = Flask(__name__, static_folder="public", static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = 100 * 1024


def text(value, limit=200):
    return value.strip()[:limit] if isinstance(value, str) else ""


def make_token(user_id, role):
    exp = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=1)
    return jwt.encode({"id": str(user_id), "role": role, "exp": exp}, JWT_SECRET, algorithm="HS256")


def auth(*roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            token = request.headers.get("Authorization", "").replace("Bearer ", "")
            try:
                request.user = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
            except jwt.PyJWTError:
                return jsonify(error="Please log in"), 401
            if roles and request.user["role"] not in roles:
                return jsonify(error="Not allowed"), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


@app.get("/")
def home():
    return app.send_static_file("index.html")


@app.post("/api/register")
def register():
    d = request.get_json(silent=True) or {}
    name, email = text(d.get("name")), text(d.get("email")).lower()
    password = d.get("password")
    role = d.get("role") if d.get("role") in ROLES else "student"
    if not name or "@" not in email or not isinstance(password, str) or not 8 <= len(password.encode()) <= 72:
        return jsonify(error="Name, email and a password of 8 to 72 characters are required"), 400
    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())
    try:
        result = db.users.insert_one({"name": name, "email": email, "password": hashed, "role": role})
    except DuplicateKeyError:
        return jsonify(error="Already exists"), 409
    return jsonify(token=make_token(result.inserted_id, role), role=role), 201


@app.post("/api/login")
def login():
    d = request.get_json(silent=True) or {}
    user = db.users.find_one({"email": text(d.get("email")).lower()})
    password = d.get("password")
    if not user or not isinstance(password, str) or not bcrypt.checkpw(password.encode()[:72], user["password"]):
        return jsonify(error="Wrong email or password"), 401
    return jsonify(token=make_token(user["_id"], user["role"]), role=user["role"])


@app.get("/api/jobs")
def list_jobs():
    jobs = [{"_id": str(j["_id"]), "title": j["title"], "company": j["company"],
             "location": j.get("location", ""), "skills": j.get("skills", [])}
            for j in db.jobs.find().sort("_id", -1).limit(200)]
    return jsonify(jobs)


@app.post("/api/jobs")
@auth("company", "recruiter")
def add_job():
    d = request.get_json(silent=True) or {}
    title, company = text(d.get("title")), text(d.get("company"))
    if not title or not company:
        return jsonify(error="Invalid input"), 400
    skills = [text(s, 40) for s in d.get("skills", [])[:20]] if isinstance(d.get("skills"), list) else []
    job = {"title": title, "company": company, "location": text(d.get("location")),
           "skills": [s for s in skills if s], "postedBy": request.user["id"]}
    result = db.jobs.insert_one(job)
    return jsonify(_id=str(result.inserted_id), title=title, company=company), 201


@app.post("/api/jobs/<job_id>/apply")
@auth("student", "developer")
def apply(job_id):
    try:
        oid = ObjectId(job_id)
    except InvalidId:
        return jsonify(error="Invalid input"), 400
    if not db.jobs.find_one({"_id": oid}):
        return jsonify(error="Job not found"), 404
    try:
        db.applications.insert_one({"user": request.user["id"], "job": oid, "status": "Applied"})
    except DuplicateKeyError:
        return jsonify(error="Already exists"), 409
    return jsonify(status="Applied"), 201


@app.get("/api/applications")
@auth("student", "developer")
def my_applications():
    out = []
    for a in db.applications.find({"user": request.user["id"]}):
        job = db.jobs.find_one({"_id": a["job"]}) or {}
        out.append({"title": job.get("title"), "company": job.get("company"), "status": a["status"]})
    return jsonify(out)


@app.errorhandler(Exception)
def fail(err):
    code = getattr(err, "code", 500)
    if code == 500:
        app.logger.exception(err)
    return jsonify(error="Server error" if code == 500 else getattr(err, "name", "Error")), code


if __name__ == "__main__":
    app.run(port=int(os.environ.get("PORT", 5000)))
