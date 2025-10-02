import { useState, useEffect } from "react";
import { useAiProviderSettings, useSaveAiProviderSettings, useTestOllamaConnection, useTestDbisamConnection } from "../api/settings";

type ConnectionStatus = 'checking' | 'connected' | 'disconnected' | 'error';

type ProviderType = 'OpenAI' | 'Ollama' | 'Azure';

type ProviderSettings = {
  openai: {
    apiKey: string;
    model: string;
  };
  ollama: {
    baseUrl: string;
    model: string;
  };
  azure: {
    apiKey: string;
    endpoint: string;
    model: string;
  };
};

export const SettingsPage = () => {
  const [selectedProvider, setSelectedProvider] = useState<ProviderType>('Ollama');
  const [settings, setSettings] = useState<ProviderSettings>({
    openai: {
      apiKey: '',
      model: 'gpt-3.5-turbo'
    },
    ollama: {
      baseUrl: 'http://localhost:11434',
      model: 'llama3.1:8b'
    },
    azure: {
      apiKey: '',
      endpoint: '',
      model: 'gpt-35-turbo'
    }
  });
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [ollamaStatus, setOllamaStatus] = useState<ConnectionStatus>('disconnected');
  const [isStartingOllama, setIsStartingOllama] = useState(false);

  // DBISAM state
  const [dbisamConnectionString, setDbisamConnectionString] = useState('');
  const [dbisamStatus, setDbisamStatus] = useState<ConnectionStatus>('disconnected');
  const [dbisamMessage, setDbisamMessage] = useState('');
  const [dbisamDriverInstalled, setDbisamDriverInstalled] = useState(false);

  // API hooks
  const { data: backendSettings, isLoading: _isLoadingSettings } = useAiProviderSettings();
  const { mutateAsync: saveSettings } = useSaveAiProviderSettings();
  const { mutateAsync: testOllama } = useTestOllamaConnection();
  const { mutateAsync: testDbisam } = useTestDbisamConnection();

  // Load settings from backend on mount
  useEffect(() => {
    if (backendSettings) {
      setSelectedProvider((backendSettings.provider as ProviderType) || 'Ollama');
      
      if (backendSettings.ollama) {
        setSettings(prev => ({
          ...prev,
          ollama: {
            baseUrl: backendSettings.ollama?.baseUrl || prev.ollama.baseUrl,
            model: backendSettings.ollama?.model || prev.ollama.model
          }
        }));
      }
      
      if (backendSettings.openAI) {
        setSettings(prev => ({
          ...prev,
          openai: {
            apiKey: backendSettings.openAI?.apiKey || prev.openai.apiKey,
            model: backendSettings.openAI?.model || prev.openai.model
          }
        }));
      }
      
      if (backendSettings.azure) {
        setSettings(prev => ({
          ...prev,
          azure: {
            apiKey: backendSettings.azure?.apiKey || prev.azure.apiKey,
            endpoint: backendSettings.azure?.endpoint || prev.azure.endpoint,
            model: backendSettings.azure?.model || prev.azure.model
          }
        }));
      }
    }
  }, [backendSettings]);

  const handleSave = async () => {
    setSaveStatus('saving');
    try {
      await saveSettings({
        provider: selectedProvider,
        ollama: {
          baseUrl: settings.ollama.baseUrl,
          model: settings.ollama.model
        },
        openAI: {
          apiKey: settings.openai.apiKey,
          model: settings.openai.model
        },
        azure: {
          apiKey: settings.azure.apiKey,
          endpoint: settings.azure.endpoint,
          model: settings.azure.model
        }
      });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (_error) {
      console.error('Failed to save settings:', error);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }
  };

  const updateSetting = (provider: keyof ProviderSettings, key: string, value: string) => {
    setSettings(prev => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        [key]: value
      }
    }));
  };

  const checkOllamaConnection = async () => {
    setOllamaStatus('checking');
    try {
      const result = await testOllama({
        baseUrl: settings.ollama.baseUrl,
        model: settings.ollama.model
      });
      
      if (result.status === 'connected') {
        setOllamaStatus('connected');
      } else {
        setOllamaStatus('disconnected');
      }
    } catch (_error) {
      console.error('Ollama connection test failed:', error);
      setOllamaStatus('disconnected');
    }
  };

  const startOllama = async () => {
    setIsStartingOllama(true);
    try {
      // Call backend API to start Ollama
      const response = await fetch('/api/ollama/start', {
        method: 'POST',
      });

      if (response.ok) {
        // Wait a moment for Ollama to start, then check connection
        setTimeout(() => {
          checkOllamaConnection();
          setIsStartingOllama(false);
        }, 3000);
      } else {
        setIsStartingOllama(false);
        setOllamaStatus('error');
      }
    } catch (_error) {
      setIsStartingOllama(false);
      setOllamaStatus('error');
    }
  };

  const checkDbisamConnection = async () => {
    if (!dbisamConnectionString.trim()) {
      setDbisamMessage('Please enter a connection string');
      setDbisamStatus('error');
      return;
    }

    setDbisamStatus('checking');
    setDbisamMessage('Testing connection...');

    try {
      const result = await testDbisam({
        connectionString: dbisamConnectionString
      });

      if (result.status === 'connected') {
        setDbisamStatus('connected');
        setDbisamMessage(`✓ Connected to ${result.databaseName} (${result.tableCount} tables)`);
        setDbisamDriverInstalled(true);
      } else if (result.status === 'error') {
        setDbisamStatus('error');
        setDbisamMessage(result.message);
        setDbisamDriverInstalled(result.driverInstalled);
      } else {
        setDbisamStatus('disconnected');
        setDbisamMessage(result.message);
        setDbisamDriverInstalled(result.driverInstalled);
      }
    } catch (error) {
      console.error('DBISAM connection test failed:', error);
      setDbisamStatus('error');
      setDbisamMessage('Connection test failed. Check your connection string.');
      setDbisamDriverInstalled(false);
    }
  };

  const getStatusColor = (status: ConnectionStatus) => {
    switch (status) {
      case 'connected': return 'text-emerald-400';
      case 'disconnected': return 'text-red-400';
      case 'checking': return 'text-yellow-400';
      case 'error': return 'text-red-400';
      default: return 'text-slate-400';
    }
  };

  const getStatusText = (status: ConnectionStatus) => {
    switch (status) {
      case 'connected': return '✓ Connected';
      case 'disconnected': return '✗ Disconnected';
      case 'checking': return '⏳ Checking...';
      case 'error': return '✗ Error';
      default: return 'Unknown';
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-slate-900/40">
        <h2 className="text-lg font-semibold text-white">AI Provider Settings</h2>
        <p className="mt-1 text-sm text-slate-400">
          Configure your AI providers for natural language to SQL conversion and query explanations.
        </p>
        
        {/* Provider Selection */}
        <div className="mt-6">
          <label className="block text-sm font-semibold text-slate-200 mb-3">Default Provider</label>
          <div className="flex gap-2">
            {(['Ollama', 'OpenAI', 'Azure'] as ProviderType[]).map(provider => (
              <button
                key={provider}
                onClick={() => setSelectedProvider(provider)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedProvider === provider
                    ? 'bg-cyan-500 text-slate-900'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {provider}
              </button>
            ))}
          </div>
        </div>

        {/* Ollama Settings */}
        {selectedProvider === 'Ollama' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <h3 className="text-sm font-semibold text-slate-200 mb-4">Ollama Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">Base URL</label>
                  <input
                    type="text"
                    value={settings.ollama.baseUrl}
                    onChange={(e) => updateSetting('ollama', 'baseUrl', e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                    placeholder="http://localhost:11434"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">Model</label>
                  <select
                    value={settings.ollama.model}
                    onChange={(e) => updateSetting('ollama', 'model', e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  >
                    <option value="llama3.1:8b">Llama 3.1 8B</option>
                    <option value="codellama:13b">CodeLlama 13B</option>
                    <option value="sqlcoder:latest">SQLCoder</option>
                    <option value="qwen2.5:7b">Qwen2.5 7B</option>
                  </select>
                </div>
                
                {/* Ollama Connection Status */}
                <div className="mt-4 pt-4 border-t border-slate-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-medium text-slate-300">Connection Status</h4>
                      <p className={`text-sm font-semibold ${getStatusColor(ollamaStatus)}`}>
                        {getStatusText(ollamaStatus)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={checkOllamaConnection}
                        disabled={ollamaStatus === 'checking'}
                        className="px-3 py-1 text-xs font-medium rounded-md bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {ollamaStatus === 'checking' ? 'Testing...' : 'Test Connection'}
                      </button>
                      {(ollamaStatus === 'disconnected' || ollamaStatus === 'error') && (
                        <button
                          onClick={startOllama}
                          disabled={isStartingOllama}
                          className="px-3 py-1 text-xs font-medium rounded-md bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          {isStartingOllama ? 'Starting...' : 'Start Ollama'}
                        </button>
                      )}
                    </div>
                  </div>
                  {ollamaStatus === 'connected' && (
                    <p className="mt-1 text-xs text-slate-500">
                      Ollama is running and ready for natural language queries
                    </p>
                  )}
                  {(ollamaStatus === 'disconnected' || ollamaStatus === 'error') && (
                    <p className="mt-1 text-xs text-slate-500">
                      Ollama service is not available. Click "Start Ollama" to activate it.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* OpenAI Settings */}
        {selectedProvider === 'OpenAI' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <h3 className="text-sm font-semibold text-slate-200 mb-4">OpenAI Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">API Key</label>
                  <input
                    type="password"
                    value={settings.openai.apiKey}
                    onChange={(e) => updateSetting('openai', 'apiKey', e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                    placeholder="sk-..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">Model</label>
                  <select
                    value={settings.openai.model}
                    onChange={(e) => updateSetting('openai', 'model', e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  >
                    <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                    <option value="gpt-4">GPT-4</option>
                    <option value="gpt-4-turbo">GPT-4 Turbo</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Azure Settings */}
        {selectedProvider === 'Azure' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <h3 className="text-sm font-semibold text-slate-200 mb-4">Azure OpenAI Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">API Key</label>
                  <input
                    type="password"
                    value={settings.azure.apiKey}
                    onChange={(e) => updateSetting('azure', 'apiKey', e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                    placeholder="Your Azure OpenAI API key"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">Endpoint</label>
                  <input
                    type="text"
                    value={settings.azure.endpoint}
                    onChange={(e) => updateSetting('azure', 'endpoint', e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                    placeholder="https://your-resource.openai.azure.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">Deployment Name</label>
                  <input
                    type="text"
                    value={settings.azure.model}
                    onChange={(e) => updateSetting('azure', 'model', e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                    placeholder="gpt-35-turbo"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Save Button */}
        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving'}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saveStatus === 'saving' ? 'Saving...' : 'Save Settings'}
          </button>
          {saveStatus === 'saved' && (
            <span className="text-sm text-emerald-400">✓ Settings saved successfully</span>
          )}
          {saveStatus === 'error' && (
            <span className="text-sm text-red-400">✗ Failed to save settings</span>
          )}
        </div>
      </section>

      {/* Database Settings Section */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-slate-900/40">
        <h2 className="text-lg font-semibold text-white">Database Settings</h2>
        <p className="mt-1 text-sm text-slate-400">
          Configure database connections and DBISAM integration settings.
        </p>
        <div className="mt-6 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-sm font-semibold text-slate-200 mb-4">DBISAM Configuration</h3>

            {/* Driver Status */}
            <div className="mb-4 p-3 rounded-lg bg-slate-900/60 border border-slate-700">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">ODBC Driver Status:</span>
                <span className={`text-xs font-semibold ${dbisamDriverInstalled ? 'text-emerald-400' : 'text-yellow-400'}`}>
                  {dbisamDriverInstalled ? '✓ Installed' : '⚠ Not Detected'}
                </span>
              </div>
              {!dbisamDriverInstalled && (
                <p className="mt-2 text-xs text-slate-500">
                  Install the DBISAM ODBC driver to enable database connectivity
                </p>
              )}
            </div>

            {/* Connection String Input */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">Connection String</label>
                <input
                  type="text"
                  value={dbisamConnectionString}
                  onChange={(e) => setDbisamConnectionString(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  placeholder="Driver={DBISAM 4 ODBC Driver};Database=C:\path\to\database;..."
                />
                <p className="mt-1 text-xs text-slate-500">
                  Example: Driver={`{DBISAM 4 ODBC Driver}`};Database=D:\IQRetail\Data;
                </p>
              </div>

              {/* Test Connection Button */}
              <div className="flex items-center gap-3">
                <button
                  onClick={checkDbisamConnection}
                  disabled={dbisamStatus === 'checking' || !dbisamConnectionString.trim()}
                  className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {dbisamStatus === 'checking' ? 'Testing...' : 'Test Connection'}
                </button>
                <span className={`text-xs font-medium ${getStatusColor(dbisamStatus)}`}>
                  {getStatusText(dbisamStatus)}
                </span>
              </div>

              {/* Status Message */}
              {dbisamMessage && (
                <div className={`p-3 rounded-lg border ${
                  dbisamStatus === 'connected'
                    ? 'bg-emerald-900/20 border-emerald-700/50 text-emerald-300'
                    : dbisamStatus === 'error'
                    ? 'bg-red-900/20 border-red-700/50 text-red-300'
                    : 'bg-yellow-900/20 border-yellow-700/50 text-yellow-300'
                }`}>
                  <p className="text-xs">{dbisamMessage}</p>
                </div>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-sm font-semibold text-slate-200">Data Source Discovery</h3>
            <p className="mt-1 text-xs text-slate-400">
              Last scan: D:\IQRetail - 154 files discovered
            </p>
            <p className="mt-1 text-xs text-slate-400">
              DBISAM databases found: 47 tables across multiple directories
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
