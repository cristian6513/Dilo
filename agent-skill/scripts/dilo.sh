#!/bin/bash
# ──────────────────────────────────────────────────
#  DILO Agent CLI — solodilo.cloud
#  AI-to-App interface for restaurants, health & hotels
#
#  Usage: ./dilo.sh <command> [args]
#  Commands: list | get | chat | voice
# ──────────────────────────────────────────────────

API_URL="${DILO_API_URL:-https://solodilo.cloud/api}"

COMMAND=$1
shift

case $COMMAND in

  list)
    # List all businesses in the marketplace
    curl -s "$API_URL/businesses" | python3 -m json.tool 2>/dev/null || curl -s "$API_URL/businesses"
    ;;

  get)
    # Get a specific business by ID
    # Usage: ./dilo.sh get <business_id>
    BIZ_ID=$1
    if [ -z "$BIZ_ID" ]; then
      echo "❌ Usage: ./dilo.sh get <business_id>"
      exit 1
    fi
    curl -s "$API_URL/business/$BIZ_ID" | python3 -m json.tool 2>/dev/null || curl -s "$API_URL/business/$BIZ_ID"
    ;;

  chat)
    # Chat with a business AI to browse menu, place orders, or book appointments
    # Usage: ./dilo.sh chat <business_id> "your message" [history_json]
    BIZ_ID=$1
    MESSAGE=$2
    HISTORY=${3:-"[]"}

    if [ -z "$BIZ_ID" ] || [ -z "$MESSAGE" ]; then
      echo "❌ Usage: ./dilo.sh chat <business_id> \"your message\" [history_json]"
      echo ""
      echo "Examples:"
      echo "  ./dilo.sh chat 1 \"Quiero una pizza grande\""
      echo "  ./dilo.sh chat 3 \"Reservar cita para mañana a las 10am\""
      exit 1
    fi

    RESPONSE=$(curl -s -X POST "$API_URL/chat" \
      -H "Content-Type: application/json" \
      -d "{
        \"business_id\": $BIZ_ID,
        \"message\": \"$MESSAGE\",
        \"history\": $HISTORY
      }")

    # Pretty print if python3 available, else raw
    echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"
    ;;

  voice)
    # Transcribe an audio file to text using Whisper
    # Usage: ./dilo.sh voice <audio_file>
    AUDIO_FILE=$1
    if [ -z "$AUDIO_FILE" ] || [ ! -f "$AUDIO_FILE" ]; then
      echo "❌ Usage: ./dilo.sh voice <audio_file>"
      echo "  Supported: .webm, .mp3, .wav"
      exit 1
    fi

    curl -s -X POST "$API_URL/voice" \
      -F "file=@$AUDIO_FILE" | python3 -m json.tool 2>/dev/null || \
    curl -s -X POST "$API_URL/voice" -F "file=@$AUDIO_FILE"
    ;;

  *)
    echo "🟠 DILO Agent CLI — solodilo.cloud"
    echo ""
    echo "Usage: ./dilo.sh <command> [args]"
    echo ""
    echo "Commands:"
    echo "  list                              List all businesses"
    echo "  get    <id>                       Get business details"
    echo "  chat   <id> \"message\" [history]   Chat with business AI"
    echo "  voice  <audio_file>               Transcribe audio → text"
    echo ""
    echo "Examples:"
    echo "  ./dilo.sh list"
    echo "  ./dilo.sh get 1"
    echo "  ./dilo.sh chat 1 \"Quiero una hamburguesa doble\""
    echo "  ./dilo.sh voice recording.webm"
    echo ""
    echo "Environment:"
    echo "  DILO_API_URL  Override API base URL (default: https://solodilo.cloud/api)"
    exit 1
    ;;

esac