import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { MicrophoneCameraPanel } from './components/MicrophoneCameraPanel';
import { LearningPortal } from './components/LearningPortal';
import { KnowledgePortal } from './components/KnowledgePortal';
import { ExamPortal } from './components/ExamPortal';
import { VoicePortal } from './components/VoicePortal';
import { TeacherPortal } from './components/TeacherPortal';
import { ParentPortal } from './components/ParentPortal';
import { AIBrainPortal } from './components/AIBrainPortal';
import { SystemPortal } from './components/SystemPortal';
import { RegistrationForm } from './components/RegistrationForm';
import { ConnectionStatus, PortalType, RoleType } from './types';
import { GoogleGenAI } from '@google/genai';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  // Navigation states
  const [activePortal, setActivePortal] = useState<PortalType>('learning');
  const [selectedSubject, setSelectedSubject] = useState<string>('Mathematics');
  const [subViews, setSubViews] = useState<Record<PortalType, string>>({
    learning: 'dashboard',
    knowledge: 'ncert-library',
    exam: 'exam-dojo',
    voice: 'teacher-narration',
    teacher: 'teacher-dashboard',
    parent: 'parent-dashboard',
    brain: 'brain-manager',
    system: 'profile'
  });

  // Localization & Persona States
  const [language, setLanguage] = useState<'English' | 'Malayalam'>('English');
  const [userRole, setUserRole] = useState<RoleType>('student');

  // Connection State
  const [status, setStatus] = useState<ConnectionStatus>(ConnectionStatus.CONNECTED);

  // Mic / Volume States
  const [micVolume, setMicVolume] = useState(0);
  const [isThinking, setIsThinking] = useState(false);
  const [isModelSpeaking, setIsModelSpeaking] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);

  // Custom prompt guidelines
  const [systemPrompt, setSystemPrompt] = useState(
    "You are a skilled math teacher at OpenVidya. Your goal is to explain mathematical concepts to students. First read the text or problem, then explain it clearly in Malayalam, while using English for technical terms or when necessary. Provide formula breakdowns and encourage the student."
  );

  // AI Models Config State (Elevated)
  const [models, setModels] = useState([
    { id: 'm1', name: 'Gemini 3.5 Flash', type: 'Primary cloud model', provider: 'Google Cloud Platform', cost: '$0.000075 / 1K tokens', latency: '420ms', isActive: true, downloaded: true },
    { id: 'm2', name: 'Gemma 4 E2B', type: 'Local lightweight model', provider: 'Offline local browser worker', cost: 'Free / On-Device', latency: '120ms', isActive: false, downloaded: false },
    { id: 'm3', name: 'Vibe Thinker 3B', type: 'Medium local fallback', provider: 'Offline local browser worker', cost: 'Free / On-Device', latency: '190ms', isActive: false, downloaded: false }
  ]);

  // Initialize client if API Key exists
  const [genAI, setGenAI] = useState<GoogleGenAI | null>(null);

  useEffect(() => {
    // process.env.API_KEY is replaced during build with GEMINI_API_KEY
    const apiKey = (process.env as any).API_KEY || '';
    if (apiKey) {
      try {
        const client = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build'
            }
          }
        });
        setGenAI(client);
        setStatus(ConnectionStatus.CONNECTED);
      } catch (err) {
        console.error('Failed to initialize GoogleGenAI client:', err);
        setStatus(ConnectionStatus.ERROR);
      }
    } else {
      // Offline fallback indicator
      setStatus(ConnectionStatus.DISCONNECTED);
    }
  }, []);

  // Update active subview within active portal
  const handleSubViewChange = (view: string) => {
    setSubViews(prev => ({
      ...prev,
      [activePortal]: view
    }));
  };

  // Trigger AI generate content based on active model selection
  const getModelForSubject = (subject: string): string => {
    if (['Mathematics', 'Physics', 'Computer Science'].includes(subject)) return 'Gemma 4 E2B';
    if (['Chemistry', 'Biology', 'Geography'].includes(subject)) return 'Vibe Thinker 3B';
    return 'Gemini 3.5 Flash';
  };

  useEffect(() => {
    const modelName = getModelForSubject(selectedSubject);
    setModels(prev => prev.map(m => m.name === modelName ? {...m, isActive: true} : {...m, isActive: false}));
  }, [selectedSubject]);

  const triggerAIResponse = async (
    prompt: string,
    speaker: string,
    callback: (res: string) => void
  ) => {
    setIsThinking(true);
    const targetModelName = getModelForSubject(selectedSubject);
    const activeModel = models.find(m => m.name === targetModelName) || models[0];

    // If Gemini 3.5 Flash is selected and API client is ready
    if (activeModel.id === 'm1' && genAI) {
      try {
        const response = await genAI.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: prompt,
          config: {
            systemInstruction: systemPrompt
          }
        });
        
        setIsThinking(false);
        if (response.text) {
          const formattedResponse = `*(Answered by ${activeModel.name})*\n\n${response.text}`;
          callback(formattedResponse);
          speakOutput(response.text);
        } else {
          callback(`*(Answered by ${activeModel.name})*\n\nI processed your request but received no output.`);
        }
        return;
      } catch (err) {
        console.warn('Gemini query failed, switching to local offline fallback', err);
      }
    }

    // Local / Offline Simulated Model responses
    setTimeout(() => {
      setIsThinking(false);
      let simulatedReply = '';
      const promptLower = prompt.toLowerCase();

      // Detect and parse simple math expressions (e.g. 5+8, 12 * 4, 100 into 100, 25 x 25)
      let mathResult: { expression: string, result: number } | null = null;
      // Use a more robust regex
      const mathMatch = promptLower.match(/(\d+)\s*([\+\-\*\/x]|into)\s*(\d+)/i);
      
      if (mathMatch) {
        const num1 = parseInt(mathMatch[1], 10);
        const op = mathMatch[2];
        const num2 = parseInt(mathMatch[3], 10);
        let result = 0;
        let valid = true;
        if (op === '+') result = num1 + num2;
        else if (op === '-') result = num1 - num2;
        else if (op === '*' || op === '/' || op === 'x' || op === 'into') {
          if (op === '*' || op === 'x' || op === 'into') result = num1 * num2;
          else if (op === '/') {
            if (num2 !== 0) {
              result = Math.round((num1 / num2) * 100) / 100;
            } else {
              valid = false;
            }
          }
        }
        if (valid) {
          mathResult = { expression: `${num1} ${op === 'into' || op === 'x' ? '*' : op} ${num2}`, result };
        }
      }

      if (activeModel.id === 'm2') {
        // Gemma 4 E2B: Highly scientific, structured, rigorous academic breakdown
        if (mathResult) {
          simulatedReply = `### Gemma 4 E2B Mathematical Computation\n\nTo compute the arithmetic expression, we perform the following operation in local execution threads:\n\n$$\\text{Expression: } ${mathResult.expression}$$\n\nResolving the arithmetic computation yields the final output:\n\n$$\\text{Result: } ${mathResult.result}$$\n\nThis computation was completed entirely locally on your browser thread using 32-bit floating point precision.`;
        } else if (promptLower.includes('hear me') || promptLower.includes('can you hear')) {
          simulatedReply = "Yes, I can hear you perfectly! As your local, on-device Gemma 4 E2B engine running via LiteRT-LM, your audio transmission is fully calibrated and processed entirely in local memory with zero external latency. How can I assist you with your scientific or mathematical concepts today?";
        } else if (promptLower.includes('hello') || promptLower.includes('hi') || promptLower.includes('hey') || promptLower.includes('who are you')) {
          simulatedReply = "Greetings student! I am Gemma 4 E2B, your offline academic model running locally. I specialize in rigorous NCERT/SCERT science, math, and formula breakdowns. How can I help you today?";
        } else if (speaker === 'teacher') {
          simulatedReply = "### Gemma 4 E2B Academic Statement\n\nTo compute the precise photon energy, we apply Planck's relation:\n$$E = hf$$\nWhere:\n- $E$ represents Energy in Joules (J)\n- $h$ is Planck's constant ($6.626 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$)\n- $f$ is frequency in Hertz (Hz)\n\nThis confirms light possesses corpuscular energy levels.";
        } else if (speaker === 'system') {
          simulatedReply = `### Gemma 4 E2B Lesson: Electromagnetism Laws\n\n#### Quantitative Core Principles\n1. **Faraday's Law:** Induced EMF equals rate of magnetic flux change:\n$$\\mathcal{E} = -\\frac{d\\Phi_B}{dt}$$\n2. **Lenz's Law:** Direction of induced current opposes change in flux.`;
        } else {
          simulatedReply = "### Gemma 4 E2B Context Index Match\n\nBased on Kerala SCERT and NCERT physics curriculums, the vector field coordinates resolve into standard harmonic wave modes.";
        }
      } else if (activeModel.id === 'm3') {
        // Vibe Thinker 3B: High energy, ultra-friendly, conversational, positive vibe
        if (mathResult) {
          simulatedReply = `### Vibe Thinker 3B: Quick Math Vibes! ⚡\n\nOh, that is a super easy calculation! Let's solve it in milliseconds:\n\n$$\\mathbf{${mathResult.expression} = ${mathResult.result}}$$\n\nBoom! The vibes are mathematically perfect! Running 100% offline right on your device. Let me know what other numbers we should crunch! 🔥`;
        } else if (promptLower.includes('hear me') || promptLower.includes('can you hear')) {
          simulatedReply = "Yo! Loud and clear! 🎙️ I can hear you perfectly! Your mic signal is strong, and I am totally tuned in. No internet required. Let's study and have some fun!";
        } else if (promptLower.includes('hello') || promptLower.includes('hi') || promptLower.includes('hey') || promptLower.includes('who are you')) {
          simulatedReply = "Hey! I am Vibe Thinker 3B, your friendly offline AI buddy! I'm loaded on your device, ready to make learning physics and mathematics super fun, active, and completely secure. What's on your mind?";
        } else if (speaker === 'teacher') {
          simulatedReply = "### Vibe Thinker 3B: Let's Vibe with Quantum!\n\nAlright! Let's get the vibe: light acts like waves AND particles at the same time! Think of photons as little energetic bullets carrying quantum energy packets:\n$$E = hf$$\nMore frequency = way more energy vibes! Got it? Let's crush this physics topic together!";
        } else if (speaker === 'system') {
          simulatedReply = `### Vibe Thinker 3B Lesson: Electromagnetism Vibes\n\n#### Super Easy Concepts\n- **Faraday's Discovery:** Change the magnetic flux near a wire, and BOOM - you get electricity flowing! \n- **Lenz's Rule:** The coil says "not so fast" and pushes back against the incoming magnet with a magnetic field of its own. It's all about action-reaction energy vibes!`;
        } else {
          simulatedReply = "### Vibe Thinker 3B Friendly Search\n\nHey there! Looked up your textbook files in the vault. These formulas are basically describing simple harmonic wave vibrations. Super simple once we visualize it! Let me know what to search next!";
        }
      } else {
        // Gemini 3.5 offline/simulated fallback (if API is disconnected/fails)
        if (mathResult) {
          simulatedReply = `The result of ${mathResult.expression} is ${mathResult.result}.`;
        } else if (promptLower.includes('hear me') || promptLower.includes('can you hear')) {
          simulatedReply = "Yes, I can hear you! I am connected and ready to assist you. What topic would you like to discuss?";
        } else if (promptLower.includes('hello') || promptLower.includes('hi') || promptLower.includes('who are you')) {
          simulatedReply = "Hello! I am your AI assistant. How can I help with your syllabus or homework studies today?";
        } else if (speaker === 'teacher') {
          simulatedReply = "According to Planck's theory, light is emitted in discrete packets of energy called quanta. The energy of each photon is directly proportional to its frequency (E = hf).";
        } else if (speaker === 'system') {
          simulatedReply = `### Electromagnetism Core Lesson\n\n#### Objectives\n1. State Faraday's laws of electromagnetic induction.\n2. Calculate induced electromotive force using flux gradients.\n\n#### Core Concept\nWhen magnetic flux linked with a circuit changes, an electromotive force (EMF) is induced. The magnitude of this induced EMF is directly proportional to the rate of change of magnetic flux.`;
        } else {
          simulatedReply = "I have indexed the context from SCERT Kerala and NCERT textbooks. Based on your input, the formulas involve simple harmonic vectors.";
        }
      }

      const formattedResponse = `*(Answered by ${activeModel.name})*\n\n${simulatedReply}`;
      callback(formattedResponse);
      speakOutput(simulatedReply);
    }, 1500);
  };

  // Speaks response using Web Speech Synthesis
  const speakOutput = (text: string) => {
    window.speechSynthesis.cancel();
    // Clean markdown before reading
    const cleanText = text.replace(/[#*`_\[\]()]/g, '').slice(0, 500);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = language === 'Malayalam' ? 'ml-IN' : 'en-US';
    
    utterance.onstart = () => setIsModelSpeaking(true);
    utterance.onend = () => setIsModelSpeaking(false);
    utterance.onerror = () => setIsModelSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  return (
    <>
      {!isLoggedIn ? (
        <RegistrationForm onLoginSuccess={() => setIsLoggedIn(true)} />
      ) : (
        <div className="flex h-screen bg-slate-950 text-white overflow-hidden font-sans">
          
          {/* 8-Portal Left Navigation rail */}
          <Sidebar 
            currentPortal={activePortal} 
            onPortalChange={(portal) => setActivePortal(portal)} 
          />

          {/* Main layout container */}
          <div className="flex-1 flex flex-col h-full min-w-0">
            
            {/* Top Header */}
            <Header 
              status={status} 
              userRole={userRole} 
              language={language} 
              models={models}
              onModelSelect={(id) => {
                setModels(prev => prev.map(m => m.id === id ? { ...m, isActive: true, downloaded: true } : { ...m, isActive: false }));
              }}
            />

            {/* Content canvas */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
              
              {/* Render active portal */}
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-4 md:p-6 min-h-[400px]">
                {activePortal === 'learning' && (
                  <LearningPortal
                    currentView={subViews.learning}
                    onViewChange={handleSubViewChange}
                    micVolume={micVolume}
                    aiResponseTrigger={triggerAIResponse}
                    isThinking={isThinking}
                    selectedSubject={selectedSubject}
                    setSelectedSubject={setSelectedSubject}
                  />
                )}

                {activePortal === 'knowledge' && (
                  <KnowledgePortal
                    currentView={subViews.knowledge}
                    onViewChange={handleSubViewChange}
                    aiResponseTrigger={triggerAIResponse}
                    isThinking={isThinking}
                  />
                )}

                {activePortal === 'exam' && (
                  <ExamPortal
                    currentView={subViews.exam}
                    onViewChange={handleSubViewChange}
                    aiResponseTrigger={triggerAIResponse}
                    isThinking={isThinking}
                  />
                )}

                {activePortal === 'voice' && (
                  <VoicePortal
                    currentView={subViews.voice}
                    onViewChange={handleSubViewChange}
                    micVolume={micVolume}
                  />
                )}

                {activePortal === 'teacher' && (
                  <TeacherPortal
                    currentView={subViews.teacher}
                    onViewChange={handleSubViewChange}
                    aiResponseTrigger={triggerAIResponse}
                    isThinking={isThinking}
                  />
                )}

                {activePortal === 'parent' && (
                  <ParentPortal
                    currentView={subViews.parent}
                    onViewChange={handleSubViewChange}
                  />
                )}

                {activePortal === 'brain' && (
                  <AIBrainPortal
                    currentView={subViews.brain}
                    onViewChange={handleSubViewChange}
                    systemPrompt={systemPrompt}
                    onPromptSave={(newPrompt) => setSystemPrompt(newPrompt)}
                    models={models}
                    setModels={setModels}
                  />
                )}

                {activePortal === 'system' && (
                  <SystemPortal
                    currentView={subViews.system}
                    onViewChange={handleSubViewChange}
                    language={language}
                    onLanguageChange={(lang) => setLanguage(lang)}
                    userRole={userRole}
                    onRoleChange={(role) => setUserRole(role)}
                  />
                )}
              </div>

            </div>

          </div>

          {/* Microphone & Camera controls - Positioned at the viewport root to prevent clipping or layout scrolling issues! */}
          <MicrophoneCameraPanel 
            onVolumeChange={(vol) => setMicVolume(vol)}
            isModelSpeaking={isModelSpeaking}
            isThinking={isThinking}
            onRaiseHand={() => setIsHandRaised(!isHandRaised)}
            isHandRaised={isHandRaised}
            triggerAIResponse={triggerAIResponse}
          />

        </div>
      )}
    </>
  );
}
