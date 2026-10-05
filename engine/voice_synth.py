import os
import sys
import time
import subprocess
import threading
import asyncio
from pathlib import Path

from .config import AUDIO_DIR, load_settings

class VoiceSynthesizer:
    def __init__(self):
        self.settings = load_settings()
        self.is_speaking = False
        self._lock = threading.Lock()
        self._playback_process = None
        self.precache_standard_phrases()

    def update_settings(self, settings):
        self.settings = settings
        # Re-precache in background if phrases changed
        threading.Thread(target=self.precache_standard_phrases, daemon=True).start()

    def precache_standard_phrases(self):
        """Pre-generate mp3 files for instant zero-latency playback."""
        welcome_text = self.settings.get("welcome_phrase", "Welcome back, Mr. Anderson.")
        intruder_text = self.settings.get("intruder_phrase", "I would back the fuck away from my laptop lol.")
        shoulder_text = self.settings.get("shoulder_phrase", "Warning. Someone is looking over your shoulder.")
        voice = self.settings.get("tts_voice", "en-US-ChristopherNeural")

        welcome_file = AUDIO_DIR / "welcome_anderson.mp3"
        intruder_file = AUDIO_DIR / "intruder_warning.mp3"
        shoulder_file = AUDIO_DIR / "shoulder_surfer.mp3"
        walk_away_file = AUDIO_DIR / "walk_away.mp3"

        def _gen():
            try:
                import edge_tts
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)
                async def _save():
                    await edge_tts.Communicate(welcome_text, voice, rate="+0%", pitch="-5Hz").save(str(welcome_file))
                    await edge_tts.Communicate(intruder_text, voice, rate="+0%", pitch="-5Hz").save(str(intruder_file))
                    await edge_tts.Communicate(shoulder_text, voice, rate="+5%", pitch="-3Hz").save(str(shoulder_file))
                    await edge_tts.Communicate("User departed. Locking terminal.", voice, rate="+0%", pitch="-5Hz").save(str(walk_away_file))
                loop.run_until_complete(_save())
                loop.close()
                print("[VoiceSynth] Neural audio cache updated successfully.")
            except Exception as e:
                print(f"[VoiceSynth] Warning pre-caching neural audio: {e}")

        t = threading.Thread(target=_gen, daemon=True)
        t.start()

    def speak(self, text, alert_type="custom", blocking=False):
        """Thread-safe playback. alert_type can be 'welcome', 'intruder', 'shoulder', 'walk_away', or 'custom'."""
        with self._lock:
            if self.is_speaking:
                # Avoid overlapping audio
                return

            self.is_speaking = True

        def _runner():
            try:
                engine = self.settings.get("tts_engine", "edge")

                # Check if we have pre-cached file for zero-latency response
                audio_file = None
                if alert_type == "welcome":
                    f = AUDIO_DIR / "welcome_anderson.mp3"
                    if f.exists() and f.stat().st_size > 500:
                        audio_file = str(f)
                elif alert_type == "intruder":
                    f = AUDIO_DIR / "intruder_warning.mp3"
                    if f.exists() and f.stat().st_size > 500:
                        audio_file = str(f)
                elif alert_type == "shoulder":
                    f = AUDIO_DIR / "shoulder_surfer.mp3"
                    if f.exists() and f.stat().st_size > 500:
                        audio_file = str(f)
                elif alert_type == "walk_away":
                    f = AUDIO_DIR / "walk_away.mp3"
                    if f.exists() and f.stat().st_size > 500:
                        audio_file = str(f)

                if self.settings.get("play_sound_effects", True):
                    sfx_file = None
                    if alert_type == "welcome":
                        sfx_file = AUDIO_DIR / "access_granted.wav"
                    elif alert_type == "intruder":
                        sfx_file = AUDIO_DIR / "breach_claxon.wav"
                    elif alert_type == "shoulder":
                        sfx_file = AUDIO_DIR / "sonar_ping.wav"

                    if sfx_file and sfx_file.exists():
                        self._play_file(str(sfx_file))

                if audio_file and engine != "espeak":
                    # Play cached neural audio
                    self._play_file(audio_file)
                elif engine == "espeak":
                    self._speak_espeak(text)
                else:
                    # Generate dynamic neural speech or fallback
                    self._speak_edge_or_fallback(text)
            finally:
                with self._lock:
                    self.is_speaking = False

        t = threading.Thread(target=_runner, daemon=True)
        t.start()
        if blocking:
            t.join()

    def _play_file(self, filepath):
        try:
            # ffplay runs cleanly with no display
            self._playback_process = subprocess.Popen(
                ["/usr/bin/ffplay", "-nodisp", "-autoexit", "-loglevel", "quiet", filepath],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
            self._playback_process.wait()
        except Exception as e:
            print(f"[VoiceSynth] Playback error: {e}")

    def _speak_espeak(self, text):
        try:
            subprocess.run(
                ["/usr/bin/espeak-ng", "-v", "en-us", "-p", "35", "-s", "150", text],
                check=False
            )
        except Exception as e:
            # Fallback to spd-say
            subprocess.run(["/usr/bin/spd-say", "-t", "male1", text], check=False)

    def _speak_edge_or_fallback(self, text):
        temp_file = str(AUDIO_DIR / f"temp_{int(time.time()*1000)}.mp3")
        try:
            import edge_tts
            voice = self.settings.get("tts_voice", "en-US-ChristopherNeural")
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            async def _save():
                comm = edge_tts.Communicate(text, voice)
                await comm.save(temp_file)
            loop.run_until_complete(_save())
            loop.close()
            self._play_file(temp_file)
            if os.path.exists(temp_file):
                os.remove(temp_file)
        except Exception as e:
            print(f"[VoiceSynth] Neural fallback to espeak due to: {e}")
            self._speak_espeak(text)
