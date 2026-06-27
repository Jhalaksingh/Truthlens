from flask import Flask, request, jsonify
from flask_cors import CORS
from utils.analyzer import analyze_news, calculate_trust_score
from utils.chatbot import get_chat_response, clear_history
from newspaper import Article
import requests

app = Flask(__name__)
CORS(app)

import os
from dotenv import load_dotenv

load_dotenv()

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
NEWS_API_KEY = os.getenv("NEWS_API_KEY")

@app.route('/analyze', methods=['POST'])
def analyze():
    data = request.json
    text = data.get('text', '')
    title = data.get('title', '')
    result = analyze_news(text)

    try:
        query = title if title else text[:100]
        fc_res = requests.get(
            'https://factchecktools.googleapis.com/v1alpha1/claims:search',
            params={'query': query, 'key': GOOGLE_API_KEY},
            timeout=5
        )
        fc_data = fc_res.json()
        claims = fc_data.get('claims', [])
        if claims:
            fact_checks = []
            for claim in claims[:3]:
                rating = claim.get('claimReview', [{}])[0]
                fact_checks.append({
                    'claim': claim.get('text', ''),
                    'rating': rating.get('textualRating', ''),
                    'publisher': rating.get('publisher', {}).get('name', ''),
                    'url': rating.get('url', '')
                })
            result['fact_checks'] = fact_checks
        else:
            result['fact_checks'] = []
    except:
        result['fact_checks'] = []

    found_in_news = False
    try:
        query = title if title else text[:60]
        news_res = requests.get(
            'https://newsapi.org/v2/everything',
            params={
                'q': query,
                'apiKey': NEWS_API_KEY,
                'pageSize': 3,
                'language': 'en'
            },
            timeout=5
        )
        news_data = news_res.json()
        articles = news_data.get('articles', [])
        if articles:
            sources = [{'name': a['source']['name'], 'url': a['url']}
                      for a in articles[:3]]
            result['news_sources'] = sources
            result['found_in_news'] = True
            found_in_news = True
        else:
            result['news_sources'] = []
            result['found_in_news'] = False
    except:
        result['news_sources'] = []
        result['found_in_news'] = False

    result['trust_score'] = calculate_trust_score(
        result['prediction'],
        result['confidence'],
        result['bias'],
        result['bias_score'],
        result['clickbait'],
        result['propaganda_words'],
        found_in_news
    )

    try:
        fact_check_prompt = f"In one sentence, is this statement/news factually accurate? Reply with LIKELY TRUE or LIKELY FALSE and brief reason: {text[:300]}"
        groq_verdict = get_chat_response(fact_check_prompt, "")
        result['groq_verdict'] = groq_verdict
        if 'LIKELY FALSE' in groq_verdict.upper():
            result['prediction'] = 'Likely Fake'
            result['trust_score'] = min(result['trust_score'], 25)
        elif 'LIKELY TRUE' in groq_verdict.upper():
            result['prediction'] = 'Likely Real'
            result['trust_score'] = max(result['trust_score'], 60)
    except:
        result['groq_verdict'] = ""

    return jsonify(result)

@app.route('/chat', methods=['POST'])
def chat():
    data = request.json
    message = data.get('message', '')
    article_context = data.get('article_context', '')
    if not message:
        return jsonify({'error': 'Message nahi mila'})
    reply = get_chat_response(message, article_context)
    return jsonify({'reply': reply})

@app.route('/chat/clear', methods=['POST'])
def clear_chat():
    clear_history()
    return jsonify({'status': 'cleared'})

@app.route('/fetch-youtube', methods=['POST'])
def fetch_youtube():
    data = request.json
    url = data.get('url', '')
    if not url:
        return jsonify({'error': 'URL nahi mili'})
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
        import re
        video_id_match = re.search(r'(?:v=|\/)([0-9A-Za-z_-]{11})', url)
        if not video_id_match:
            return jsonify({'error': 'Valid YouTube URL nahi hai'})
        video_id = video_id_match.group(1)
        
        fetcher = YouTubeTranscriptApi()
        
        # Pehle English try karo, phir Hindi
        try:
            transcript_list = fetcher.fetch(video_id, languages=['en', 'en-US', 'en-GB'])
        except:
            try:
                transcript_list = fetcher.fetch(video_id, languages=['hi', 'hi-IN'])
            except:
                # Koi bhi available language lo
                transcript_list = fetcher.fetch(video_id)
        
        transcript = ' '.join([t.text for t in transcript_list])
        
        if not transcript.strip():
            return jsonify({'error': 'Transcript empty hai'})
            
        return jsonify({
            'text': transcript,
            'title': f'YouTube Video ({video_id})'
        })
    except Exception as e:
        return jsonify({'error': f'Transcript nahi mila: {str(e)}'})

@app.route('/fetch-url', methods=['POST'])
def fetch_url():
    data = request.json
    url = data.get('url', '')
    if not url:
        return jsonify({'error': 'URL nahi mili'})
    try:
        article = Article(url)
        article.download()
        article.parse()
        return jsonify({
            'text': article.text,
            'title': article.title,
            'authors': article.authors,
        })
    except Exception as e:
        return jsonify({'error': f'Article fetch nahi hua: {str(e)}'})

if __name__ == '__main__':
    app.run(debug=True)
