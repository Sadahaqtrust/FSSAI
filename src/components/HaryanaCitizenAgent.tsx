import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Mic,
  Square,
  Send,
  Volume2,
  VolumeX,
  Loader2,
  Download,
  ExternalLink,
  AlertCircle,
  BookOpen,
  Copy,
  Check,
} from 'lucide-react';
import type { AgentChatMessage } from '../types/statute.ts';
import { getSafeExternalUrl } from '../utils/url.ts';

const HARYANA_DISTRICTS: string[] = [
  'Haryana (All 22 Districts)',
  'Ambala',
  'Bhiwani',
  'Charkhi Dadri',
  'Faridabad',
  'Fatehabad',
  'Gurugram',
  'Hisar',
  'Jhajjar',
  'Jind',
  'Kaithal',
  'Karnal',
  'Kurukshetra',
  'Mahendragarh',
  'Nuh',
  'Palwal',
  'Panchkula',
  'Panipat',
  'Rewari',
  'Rohtak',
  'Sirsa',
  'Sonipat',
  'Yamunanagar',
];

const CITIZEN_PROMPTS: Array<{ label: string; query: string; lang: 'hi' | 'en' | 'bilingual' }> = [
  {
    label: 'दूध / पनीर मिलावट शिकायत (हरियाणा)',
    query: 'दूध या पनीर में मिलावट हो तो हरियाणा में आम नागरिक कहां और कैसे शिकायत करे?',
    lang: 'hi',
  },
  {
    label: 'Section 40 — खुद लैब जांच का अधिकार',
    query: 'Section 40 FSSA के तहत आम नागरिक किसी खाद्य पदार्थ की सरकारी लैब में जांच कैसे करवा सकता है और क्या फीस वापस मिलती है?',
    lang: 'hi',
  },
  {
    label: 'Section 65 — फूड पॉइजनिंग मुआवजा',
    query: 'खराब या मिलावटी खाना खाने से बीमार होने या नुकसान पर FSSA Section 65 में कितना मुआवजा मिलता है?',
    lang: 'hi',
  },
  {
    label: 'Misleading Food Ads Penalty',
    query: 'What are the legal penalties under FSSA 2005/2006 for misleading food advertisements and fake 100% pure claims?',
    lang: 'en',
  },
  {
    label: 'FDA Haryana Complaint Process',
    query: 'Step-by-step guide to file a food safety complaint with FDA Haryana and track District Designated Officer action.',
    lang: 'bilingual',
  },
];

interface HaryanaCitizenAgentProps {
  externalPrompt?: { text: string; nonce: number } | null;
  onSelectStatuteId: (statuteId: string) => void;
  statutesCount: number;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Unable to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function HaryanaCitizenAgent({
  externalPrompt,
  onSelectStatuteId,
  statutesCount,
}: HaryanaCitizenAgentProps) {
  const [language, setLanguage] = useState<'hi' | 'en' | 'bilingual'>('bilingual');
  const [district, setDistrict] = useState<string>('Haryana (All 22 Districts)');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [useWebSearch, setUseWebSearch] = useState<boolean>(false);

  const [messages, setMessages] = useState<AgentChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      language: 'bilingual',
      text: 'नमस्ते! मैं foodsafety.sadahaq.org का हरियाणा नागरिक खाद्य सुरक्षा सहायक हूँ। आप हिन्दी या English में बोलकर या लिखकर FSSA (2005/2006) Bare Act, संशोधनों, FSS Rules 2011 और FDA हरियाणा में मिलावट की शिकायत, लैब जांच (Section 40) या मुआवजे (Section 65) के बारे में पूछ सकते हैं।\n\nWelcome! Speak or type in Hindi or English to check your food safety rights under FSSA (2005/2006), Rules 2011, and Haryana FDA complaint procedures.',
      haryanaActionSteps: [
        'FDA हरियाणा मुख्यालय: SCO-94, Sector-5, Panchkula · फोन: 0172-2590001',
        'ऑनलाइन शिकायत: Food Safety Connect (foscos.fssai.gov.in) या FSSAI टोल-फ्री 1800-11-2100',
        'हरियाणा उपभोक्ता हेल्पलाइन: 1800-180-2087 या 1967',
      ],
      timestamp: new Date().toISOString(),
    },
  ]);

  const [input, setInput] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [recording, setRecording] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [transcribing, setTranscribing] = useState<boolean>(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedApi, setCopiedApi] = useState<boolean>(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, sending]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
    };
  }, []);

  const stopAudioPlayback = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    setSpeakingMsgId(null);
  };

  const playMessageAudio = async (msg: AgentChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopAudioPlayback();
      return;
    }
    stopAudioPlayback();
    setError(null);

    try {
      let base64 = msg.audioBase64;
      if (!base64) {
        setLoadingTtsId(msg.id);
        const res = await fetch('/api/agent/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: msg.text.slice(0, 1150),
            language: msg.language,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Voice playback is currently unavailable.');
        }
        base64 = data.audioBase64 as string;
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, audioBase64: base64 } : m))
        );
      }

      const audio = new Audio(`data:audio/wav;base64,${base64}`);
      audioElRef.current = audio;
      setSpeakingMsgId(msg.id);
      audio.onended = () => {
        setSpeakingMsgId(null);
        audioElRef.current = null;
      };
      audio.onerror = () => {
        setSpeakingMsgId(null);
        audioElRef.current = null;
      };
      await audio.play();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to play voice response.');
      setSpeakingMsgId(null);
    } finally {
      setLoadingTtsId(null);
    }
  };

  const sendQuery = async (
    queryText: string,
    overrideLanguage?: 'hi' | 'en' | 'bilingual',
    shouldAutoSpeak = autoSpeak
  ) => {
    const clean = queryText.trim();
    if (!clean || sending) return;

    const activeLang = overrideLanguage ?? language;
    setError(null);
    stopAudioPlayback();

    const userMsg: AgentChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      language: activeLang,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg].slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: nextHistory.slice(0, -1),
          language: activeLang,
          district,
          useWebSearch,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI legal assistant could not complete this request.');
      }

      const assistantMsg: AgentChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        language: data.detectedLanguage ?? activeLang,
        citedStatutes: data.citedStatutes,
        haryanaActionSteps: data.haryanaActionSteps,
        groundingSources: data.groundingSources,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (shouldAutoSpeak) {
        void playMessageAudio(assistantMsg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach Haryana Citizen AI Agent.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (externalPrompt && externalPrompt.text) {
      void sendQuery(externalPrompt.text, language, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt?.nonce]);

  const handleSubmitForm = (e: FormEvent) => {
    e.preventDefault();
    void sendQuery(input, language, false);
  };

  const handleToggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    setError(null);
    stopAudioPlayback();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microphone recording is not supported in this browser. Please type your question below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 400) {
          setError('Voice clip was too short. Please press Record, speak clearly, then press Stop.');
          return;
        }

        setTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await fetch('/api/agent/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: recorder.mimeType || 'audio/webm',
              language,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Could not transcribe voice input.');
          }
          const transcript = String(data.transcript || '').trim();
          if (transcript) {
            await sendQuery(transcript, language, autoSpeak);
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Voice transcription failed.');
        } finally {
          setTranscribing(false);
          setRecordSeconds(0);
        }
      };

      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 44) {
            mediaRecorderRef.current?.stop();
            setRecording(false);
            if (timerRef.current) window.clearInterval(timerRef.current);
            return 45;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setError('Microphone permission was denied. Please allow microphone access or type your query.');
    }
  };

  const handleDownloadOpenSourceBundle = () => {
    window.location.href = '/api/agent/opensource-bundle';
  };

  const handleCopyAgentEndpoint = async () => {
    const endpoint = `${window.location.origin}/api/agent/chat`;
    try {
      await navigator.clipboard.writeText(endpoint);
      setCopiedApi(true);
      window.setTimeout(() => setCopiedApi(false), 2000);
    } catch {
      setCopiedApi(false);
    }
  };

  return (
    <section
      id="citizen-agent"
      className="border-t border-[#E5DFD3] bg-[#F3EFE7] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#D6CEBE] pb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#14532D]">
              Haryana Citizen Voice &amp; Text Legal Agent · हिन्दी / English
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#1C1917] sm:text-4xl">
              Ask Your Food Safety Rights Under FSSA (2005 / 2006)
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
              Grounded directly in {statutesCount} FSSA Bare Act provisions, Parliamentary
              Amendments, FSS Rules 2011, and Haryana FDA enforcement protocols. Speak or type in
              Hindi or English for instant statutory guidance and voice read-aloud.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadOpenSourceBundle}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap border border-[#1C1917] bg-[#1C1917] px-4 py-2.5 text-xs font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#292524]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Open-Source Agent Pack</span>
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left / Main Conversational Voice & Text Desk */}
          <div className="flex flex-col border border-[#D6CEBE] bg-[#FBF9F5] lg:col-span-8">
            {/* Controls Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] bg-[#F3EFE7]/60 px-5 py-3.5">
              <div
                role="group"
                aria-label="Assistant language mode"
                className="inline-flex border border-[#D6CEBE] bg-[#FBF9F5] p-0.5"
              >
                {(
                  [
                    { id: 'hi', label: 'हिन्दी' },
                    { id: 'bilingual', label: 'दोनों / Bilingual' },
                    { id: 'en', label: 'English' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    className={`cursor-pointer whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      language === opt.id
                        ? 'bg-[#14532D] text-[#FBF9F5]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Select Haryana District"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="h-9 border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 text-xs text-[#1C1917] focus:border-[#14532D] focus:outline-none"
                >
                  {HARYANA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setAutoSpeak((v) => !v)}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap border px-3 text-xs font-medium transition-colors ${
                    autoSpeak
                      ? 'border-[#14532D] bg-[#14532D]/10 text-[#14532D]'
                      : 'border-[#D6CEBE] bg-[#FBF9F5] text-[#57534E]'
                  }`}
                >
                  {autoSpeak ? (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Voice Reply: {autoSpeak ? 'On' : 'Off'}</span>
                </button>
              </div>
            </div>

            {/* Quick Citizen Prompt Chips (Functional Buttons) */}
            <div className="border-b border-[#E5DFD3] px-5 py-3">
              <div className="text-[11px] font-medium text-[#57534E]">
                Common Haryana Citizen Questions — Click to ask:
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CITIZEN_PROMPTS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={sending || transcribing}
                    onClick={() => {
                      setLanguage(item.lang);
                      void sendQuery(item.query, item.lang, false);
                    }}
                    className="cursor-pointer border border-[#D6CEBE] bg-[#F3EFE7]/70 px-3 py-1.5 text-left text-xs text-[#1C1917] transition-colors duration-150 hover:border-[#14532D] hover:bg-[#EBE6DF] disabled:opacity-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Transcript */}
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6 max-h-[520px] min-h-[360px]">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isSpeaking = speakingMsgId === msg.id;
                const isLoadingTts = loadingTtsId === msg.id;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[85%] ${
                        isUser
                          ? 'bg-[#1C1917] px-4 py-3 text-sm text-[#FBF9F5]'
                          : 'border border-[#E5DFD3] bg-[#F3EFE7]/55 p-5 text-sm text-[#1C1917]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 pb-2 text-[11px] opacity-75">
                        <span className="font-medium">
                          {isUser
                            ? `Citizen · ${district}`
                            : 'Haryana FSSA Citizen Legal Agent'}
                        </span>
                        {!isUser && (
                          <button
                            type="button"
                            disabled={isLoadingTts}
                            onClick={() => void playMessageAudio(msg)}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#14532D] hover:underline underline-offset-4 disabled:opacity-50"
                          >
                            {isLoadingTts ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                <span>Preparing Voice...</span>
                              </>
                            ) : isSpeaking ? (
                              <>
                                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                                <span>Stop Voice</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Listen (सुनें)</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                      {/* Haryana Concrete Action Steps */}
                      {!isUser && msg.haryanaActionSteps && msg.haryanaActionSteps.length > 0 && (
                        <div className="mt-4 border-t border-[#D6CEBE] pt-3.5">
                          <div className="text-xs font-semibold text-[#14532D]">
                            Haryana Citizen Action Steps
                          </div>
                          <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#292524]">
                            {msg.haryanaActionSteps.map((step, sIdx) => (
                              <li key={sIdx} className="flex gap-2">
                                <span className="font-mono tabular-nums text-[#9A3412]">
                                  {String(sIdx + 1).padStart(2, '0')}.
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {/* Grounded Bare Act Citations */}
                      {!isUser && msg.citedStatutes && msg.citedStatutes.length > 0 && (
                        <div className="mt-4 border-t border-[#D6CEBE] pt-3">
                          <div className="text-[11px] font-medium text-[#57534E]">
                            Grounded Statutory References (Click to inspect Bare Act):
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5">
                            {msg.citedStatutes.map((cite) => (
                              <button
                                key={cite.id}
                                type="button"
                                onClick={() => onSelectStatuteId(cite.id)}
                                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#14532D] underline underline-offset-4 hover:text-[#0F3F22]"
                              >
                                <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>{cite.citation}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Live Web Grounding links if enabled */}
                      {!isUser && msg.groundingSources && msg.groundingSources.length > 0 && (
                        <div className="mt-3 border-t border-[#D6CEBE] pt-2.5">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#57534E]">
                            <span>Live Web Sources:</span>
                            {msg.groundingSources.slice(0, 3).map((src, idx) => {
                              const href = getSafeExternalUrl(src.url);
                              if (!href) return null;
                              return (
                                <a
                                  key={idx}
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#14532D] hover:underline"
                                >
                                  <span className="max-w-[180px] truncate">{src.title}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {(sending || transcribing) && (
                <div className="flex items-center gap-2.5 text-xs text-[#57534E]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#14532D]" aria-hidden="true" />
                  <span>
                    {transcribing
                      ? 'Transcribing spoken Hindi/English voice query...'
                      : 'Consulting FSSA Bare Act, Rules 2011 & Haryana FDA guidelines...'}
                  </span>
                </div>
              )}

              <div ref={transcriptEndRef} />
            </div>

            {error && (
              <div
                role="alert"
                className="mx-5 mb-3 flex items-start gap-2.5 border border-[#9A3412]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#7F1D1D]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A3412]" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Voice + Text Input Bar */}
            <form
              onSubmit={handleSubmitForm}
              className="border-t border-[#E5DFD3] bg-[#F3EFE7]/50 p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  disabled={sending || transcribing}
                  onClick={() => void handleToggleRecording()}
                  className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap px-4 text-xs font-medium transition-colors duration-150 disabled:opacity-50 ${
                    recording
                      ? 'bg-[#9A3412] text-[#FBF9F5] hover:bg-[#7C2D12]'
                      : 'border border-[#14532D] bg-[#FBF9F5] text-[#14532D] hover:bg-[#14532D] hover:text-[#FBF9F5]'
                  }`}
                >
                  {recording ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span className="font-mono tabular-nums">
                        Stop ({String(recordSeconds).padStart(2, '0')}s)
                      </span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" aria-hidden="true" />
                      <span>बोलकर पूछें / Speak</span>
                    </>
                  )}
                </button>

                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={recording || transcribing}
                  placeholder={
                    language === 'hi'
                      ? 'अपना सवाल हिन्दी या English में लिखें (जैसे: नकली घी की शिकायत कैसे करें)...'
                      : 'Type your food safety question in Hindi or English...'
                  }
                  aria-label="Ask Haryana food safety legal assistant"
                  className="h-11 flex-1 border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={sending || transcribing || !input.trim()}
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap bg-[#14532D] px-5 text-xs font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ask Agent</span>
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#57534E]">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={useWebSearch}
                    onChange={(e) => setUseWebSearch(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#14532D]"
                  />
                  <span>Augment Bare Act with live Google Search for newest Haryana circulars</span>
                </label>
                <span>Public-interest legal guidance · Not a substitute for formal counsel</span>
              </div>
            </form>
          </div>

          {/* Right Sidebar: Haryana FDA Escalation Desk + Open-Source Deployment Details */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="border border-[#D6CEBE] bg-[#FBF9F5] p-6">
              <p className="text-xs font-medium text-[#9A3412]">
                Haryana Official Escalation Desk
              </p>
              <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#1C1917]">
                FDA Haryana &amp; Helplines
              </h3>
              <dl className="mt-4 divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] text-xs">
                <div className="py-3">
                  <dt className="text-[#57534E]">State Head Office</dt>
                  <dd className="mt-0.5 font-medium text-[#1C1917]">
                    Food &amp; Drugs Administration (FDA) Haryana, SCO-94, Sector-5, Panchkula
                  </dd>
                </div>
                <div className="py-3">
                  <dt className="text-[#57534E]">FDA Haryana Office Phones</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-[#1C1917]">
                    0172-2590001 · 0172-2582557 · 0172-2583189
                  </dd>
                </div>
                <div className="py-3">
                  <dt className="text-[#57534E]">Official Grievance Emails</dt>
                  <dd className="mt-0.5 font-mono text-[#14532D]">
                    jcfood.fda-hry@gov.in · haryanafda@gmail.com
                  </dd>
                </div>
                <div className="py-3">
                  <dt className="text-[#57534E]">FSSAI National Toll-Free</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-[#1C1917]">
                    1800-11-2100 · foscos.fssai.gov.in
                  </dd>
                </div>
                <div className="py-3">
                  <dt className="text-[#57534E]">Haryana Consumer Helplines</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-[#1C1917]">
                    1800-180-2087 · 1967
                  </dd>
                </div>
              </dl>
            </div>

            <div className="border border-[#D6CEBE] bg-[#FBF9F5] p-6">
              <p className="text-xs font-medium text-[#14532D]">
                Open-Source Deployment Kit
              </p>
              <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#1C1917]">
                Deploy on Self-Hosted Open-Source LLMs
              </h3>
              <p className="mt-2.5 text-xs leading-relaxed text-[#57534E]">
                Export the complete bilingual FSSA Bare Act + Amendments + Rules 2011 RAG corpus,
                Haryana FDA escalation protocols, and ready-to-run Ollama{' '}
                <span className="font-mono text-[#1C1917]">Modelfile</span> (compatible with
                Qwen2.5, Gemma 2, Llama 3.1, Whisper, and AI4Bharat / Bhashini voice stacks).
              </p>

              <div className="mt-4 space-y-2.5">
                <a
                  href="/api/agent/opensource-bundle"
                  download="sadahaq-haryana-fssa-agent-bundle.json"
                  className="flex w-full items-center justify-between border border-[#D6CEBE] bg-[#F3EFE7] px-3.5 py-2.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE6DF]"
                >
                  <span>Download Full Open-Source Bundle (.json)</span>
                  <Download className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                </a>

                <a
                  href="/api/statutes.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-between border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE7]"
                >
                  <span>Open Live Statutory RAG Feed (/api/statutes.json)</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopyAgentEndpoint()}
                  className="flex w-full cursor-pointer items-center justify-between border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE7]"
                >
                  <span>
                    {copiedApi
                      ? 'Copied /api/agent/chat Endpoint'
                      : 'Copy REST Chat API Endpoint'}
                  </span>
                  {copiedApi ? (
                    <Check className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#57534E]" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
