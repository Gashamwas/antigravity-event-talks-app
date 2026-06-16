# BigQuery Release Notes Explorer & Tweet Hub

An elegant, high-performance web application built with Python Flask and vanilla frontend technologies that fetches the official Google Cloud BigQuery Release Notes, parses them into granular updates, and allows users to draft, preview, and share updates on X (Twitter).

Live server defaults to: **http://localhost:5050**

---

## 🌟 Key Features

*   **Dynamic Atom Feed Parser**: Fetches feed items from the [Google Cloud BigQuery release feed](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml) and splits daily entries into discrete logs by type (e.g. *Feature*, *Issue*, *Announcement*, *Change*, *Breaking*).
*   **Time-To-Live (TTL) Caching**: Caches raw API data in memory for 5 minutes to bypass rate-limits and optimize responsiveness. 
*   **Search & Pill Filter System**: Instantly search updates by keywords or filter by release note category.
*   **X/Twitter Web Intent Integration**: Safely generates pre-populated templates of release updates and forwards them to X's sharing interface.
*   **Visual Composer & Mock Feed**: Features a native-like X composer mockup (including character limit progress circles) and a simulated timeline feed so users can preview and interact with posts locally.
*   **Premium Glassmorphic Design**: Clean UI styling featuring a high-tech dark theme, custom scrollbars, glowing badges, selection outlines, and fluid transition animations.

---

## 🛠️ Technology Stack

*   **Backend**: Python, Flask, `requests`
*   **Frontend**: HTML5 (Semantic Structure), CSS3 (Vanilla design system, responsive grids, and animations), JavaScript (Vanilla ES6 logic)

---

## 📂 Project Structure

```text
├── app.py                # Flask server, Atom XML parser, caching middleware
├── requirements.txt      # List of backend dependencies
├── templates/
│   └── index.html        # Single-page semantic dashboard structure
├── static/
│   ├── style.css         # Glassmorphism theme, layout styling, and animations
│   └── script.js         # AJAX request handling, search/filter, and tweet builder logic
└── .gitignore            # Excludes venv, environment configurations, and cache files
```

---

## 🚀 Quick Start & Installation

### Prerequisites
Make sure you have Python 3 installed on your system.

### 1. Set Up Environment
Navigate to the project directory and create a virtual environment:
```bash
python3 -m venv venv
```

Activate the virtual environment:
*   **macOS / Linux**:
    ```bash
    source venv/bin/activate
    ```
*   **Windows**:
    ```bash
    .\venv\Scripts\activate
    ```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Run the Application
Start the Flask dev server:
```bash
python app.py
```
Open **[http://localhost:5050](http://localhost:5050)** in your web browser.

---

## 🧩 XML Dissection Strategy
The Google Cloud feed packages the updates of a single day inside a single `<entry>`. The backend parser splits these up cleanly into distinct cards using custom regex splits:
```python
parts = re.split(r'(?i)<h3>([^<]+)</h3>', content_html)
```
This isolates the heading category block (e.g. `<h3>Feature</h3>`) and associates the following elements directly to it.
