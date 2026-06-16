from flask import Flask, render_template, jsonify, request
import requests
import xml.etree.ElementTree as ET
import re
import time

app = Flask(__name__)

# In-memory cache for feed data
cache = {
    'data': None,
    'timestamp': 0
}
CACHE_DURATION = 300 # 5 minutes cache

def get_feed_data(bypass_cache=False):
    current_time = time.time()
    if not bypass_cache and cache['data'] and (current_time - cache['timestamp'] < CACHE_DURATION):
        return cache['data'], True
        
    try:
        url = 'https://docs.cloud.google.com/feeds/bigquery-release-notes.xml'
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        # Parse XML
        xml_content = response.text
        parsed_data = parse_release_notes(xml_content)
        
        # Update cache
        cache['data'] = parsed_data
        cache['timestamp'] = current_time
        return parsed_data, False
    except Exception as e:
        print(f"Error fetching feed: {e}")
        if cache['data']:
            # Return cached data if request fails
            return cache['data'], True
        raise e

def parse_release_notes(xml_content):
    root = ET.fromstring(xml_content)
    namespace = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = []
    
    for entry_el in root.findall('atom:entry', namespace):
        title_el = entry_el.find('atom:title', namespace)
        date_str = title_el.text if title_el is not None else 'Unknown Date'
        
        updated_el = entry_el.find('atom:updated', namespace)
        updated_str = updated_el.text if updated_el is not None else ''
        
        id_el = entry_el.find('atom:id', namespace)
        id_str = id_el.text if id_el is not None else ''
        
        link_el = entry_el.find("atom:link[@rel='alternate']", namespace)
        if link_el is None:
            link_el = entry_el.find("atom:link", namespace)
        link_str = link_el.attrib.get('href', '') if link_el is not None else ''
        
        content_el = entry_el.find('atom:content', namespace)
        content_html = content_el.text if content_el is not None else ''
        
        items = []
        # Split by <h3>(Type)</h3> tags
        parts = re.split(r'(?i)<h3>([^<]+)</h3>', content_html)
        
        if len(parts) > 1:
            for i in range(1, len(parts), 2):
                update_type = parts[i].strip()
                update_html = parts[i+1].strip() if i+1 < len(parts) else ''
                
                # Strip HTML for clean plain text preview
                plain_text = re.sub(r'<[^>]+>', '', update_html)
                plain_text = ' '.join(plain_text.split())
                
                items.append({
                    'type': update_type,
                    'html': update_html,
                    'text': plain_text
                })
        else:
            # Fallback if no <h3> tags are present
            plain_text = re.sub(r'<[^>]+>', '', content_html)
            plain_text = ' '.join(plain_text.split())
            if plain_text:
                items.append({
                    'type': 'General',
                    'html': content_html,
                    'text': plain_text
                })
                
        entries.append({
            'date': date_str,
            'updated': updated_str,
            'id': id_str,
            'link': link_str,
            'items': items
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def api_notes():
    bypass_cache = request.args.get('refresh', 'false').lower() == 'true'
    try:
        data, cached = get_feed_data(bypass_cache)
        return jsonify({
            'success': True,
            'cached': cached,
            'notes': data
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5050)

