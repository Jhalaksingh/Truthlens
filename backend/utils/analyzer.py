from transformers import pipeline
import re
from deep_translator import GoogleTranslator
from langdetect import detect

print("Loading AI models... please wait")

sentiment_pipeline = pipeline('sentiment-analysis',
    model='distilbert/distilbert-base-uncased-finetuned-sst-2-english')

fake_news_pipeline = pipeline('text-classification',
    model='mrm8488/bert-tiny-finetuned-fake-news-detection')

bias_pipeline = pipeline('text-classification',
    model='valurank/distilroberta-bias')

print("All models loaded successfully!")

CLICKBAIT_WORDS = [
    'shocking', 'unbelievable', 'secret', 'exposed', 'amazing',
    'viral', 'breaking', 'exclusive', 'sensational', 'bombshell',
    'urgent', 'warning', 'miracle', 'banned', 'censored',
    'big pharma', 'government hiding', 'they dont want',
    'share before', 'wake up', 'what doctors',
    'चौंकाने वाला', 'अविश्वसनीय', 'रहस्य', 'खुलासा', 'चमत्कार'
]

PROPAGANDA_WORDS = [
    'destroy', 'enemy', 'radical', 'evil', 'corrupt',
    'hoax', 'globalist', 'regime', 'puppet', 'traitor',
    'deep state', 'fake media', 'sheeple', 'brainwashed',
    'दुश्मन', 'भ्रष्ट', 'झूठ', 'षड्यंत्र', 'देशद्रोही'
]

FAKE_SIGNALS = [
    'big pharma', 'government hiding', 'they dont want you to know',
    'share before', 'censored', 'secret cure', 'doctors hate',
    'miracle cure', 'what they dont want', 'exposed the truth',
    'mainstream media wont', 'banned by',
    'सरकार छुपा रही', 'मीडिया नहीं बताएगा', 'वायरल सच'
]

def detect_language(text):
    try:
        lang = detect(text)
        return lang
    except:
        return 'en'

def translate_to_english(text):
    try:
        translated = GoogleTranslator(source='auto', target='en').translate(text[:4000])
        return translated
    except:
        return text

def fake_real_predict(text):
    text_lower = text.lower()
    fake_signal_count = sum(1 for signal in FAKE_SIGNALS if signal in text_lower)
    if fake_signal_count >= 2:
        return 'Likely Fake', 90
    elif fake_signal_count == 1:
        return 'Likely Fake', 70
    try:
        result = fake_news_pipeline(text[:512])[0]
        label = result['label'].upper()
        score = round(result['score'] * 100)
        if 'REAL' in label or '1' in label:
            return 'Likely Real', score
        elif 'FAKE' in label or '0' in label:
            return 'Likely Fake', score
        else:
            return 'Uncertain', score
    except Exception as e:
        print(f"Fake news model error: {e}")
        return 'Uncertain', 50

def get_bias(text):
    try:
        result = bias_pipeline(text[:512])[0]
        label = result['label'].upper()
        score = round(result['score'] * 100)
        return label, score
    except:
        result = sentiment_pipeline(text[:512])[0]
        return result['label'], round(result['score'] * 100)

def get_clickbait(text):
    text_lower = text.lower()
    found_words = []
    score = 0
    for word in CLICKBAIT_WORDS:
        if word in text_lower:
            found_words.append(word)
            score += 15
    score = min(100, score)
    return score, found_words

def propaganda_detect(text):
    text_lower = text.lower()
    found = []
    for word in PROPAGANDA_WORDS:
        if word in text_lower and word not in found:
            found.append(word)
    return found

def simple_summary(text, lang='en'):
    sentences = re.split(r'(?<=[.!?।]) +', text.strip())
    return ' '.join(sentences[:2]) if len(sentences) >= 2 else text[:200]

def calculate_trust_score(prediction, confidence, bias, bias_score,
                           clickbait, propaganda, found_in_news):
    if prediction == 'Likely Real':
        base = 75
    elif prediction == 'Likely Fake':
        base = 15
    else:
        base = 40

    if confidence >= 80:
        base += 10
    elif confidence < 50:
        base -= 10

    if bias == 'BIASED' and bias_score >= 80:
        base -= 20
    elif bias == 'BIASED':
        base -= 10

    if clickbait >= 60:
        base -= 30
    elif clickbait >= 30:
        base -= 15
    elif clickbait >= 15:
        base -= 5

    base -= len(propaganda) * 8

    if found_in_news:
        base += 15
    else:
        base -= 10

    return max(0, min(100, base))

def analyze_news(text):
    if len(text.strip()) < 20:
        return {'error': 'Text bahut chhota hai. Koi news article paste karo.'}

    # Language detect karo
    lang = detect_language(text)
    is_hindi = lang == 'hi'

    # English translation for NLP models
    if is_hindi:
        english_text = translate_to_english(text)
    else:
        english_text = text

    prediction, confidence = fake_real_predict(english_text)
    bias, bias_score = get_bias(english_text)
    clickbait, clickbait_words = get_clickbait(text)
    propaganda = propaganda_detect(text)
    summary = simple_summary(text, lang)

    return {
        'prediction': prediction,
        'confidence': confidence,
        'trust_score': 0,
        'bias': bias,
        'bias_score': bias_score,
        'clickbait': clickbait,
        'clickbait_words': clickbait_words,
        'summary': summary,
        'propaganda_words': propaganda,
        'language': 'Hindi' if is_hindi else 'English',
        'found_in_news': False,
        'news_sources': [],
        'fact_checks': []
    }