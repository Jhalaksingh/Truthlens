import requests
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

SYSTEM_PROMPT = """You are TruthLens AI Assistant — a helpful chatbot for a news credibility analyzer app.
Your job is to help users understand news credibility and fact-checking.
Answer in the same language the user writes in (Hindi or English).
Be concise and helpful. Always encourage critical thinking."""

chat_history = []

def get_chat_response(user_message, article_context=""):
    global chat_history

    try:
        if article_context:
            full_message = f"Current article: {article_context[:500]}\n\nUser question: {user_message}"
        else:
            full_message = user_message

        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        
        for msg in chat_history[-10:]:
            messages.append({"role": msg['role'], "content": msg['content']})
        
        messages.append({"role": "user", "content": full_message})

        response = requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "model": "llama-3.1-8b-instant",
                "messages": messages,
                "max_tokens": 500
            },
            timeout=15
        )

        data = response.json()
        
        if 'choices' in data:
            reply = data['choices'][0]['message']['content']
        elif 'error' in data:
            return f"Error: {data['error']['message']}"
        else:
            return "Koi response nahi mila। Dobara try karo।"

        chat_history.append({'role': 'user', 'content': full_message})
        chat_history.append({'role': 'assistant', 'content': reply})

        if len(chat_history) > 20:
            chat_history = chat_history[-20:]

        return reply

    except Exception as e:
        return f"Error: {str(e)}"

def clear_history():
    global chat_history
    chat_history = []