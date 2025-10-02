import { useState } from "react";
import { useTestDbisamConnection, DbisamConnectionTestResult } from "../api/settings";
import { useScanDbisamDatabase, DbisamSchemaResult } from "../api/data-sources";

type SetupStep = 'driver-check' | 'connection-config' | 'test-connection' | 'schema-scan' | 'complete';

interface DbisamSetupWizardProps {
  onComplete?: (connectionString: string) => void;
  onCancel?: () => void;
}

export const DbisamSetupWizard = ({ onComplete, onCancel }: DbisamSetupWizardProps) => {
  const [currentStep, setCurrentStep] = useState<SetupStep>('driver-check');
  const [connectionString, setConnectionString] = useState('');
  const [databasePath, setDatabasePath] = useState('');
  const [driverInstalled, setDriverInstalled] = useState(false);
  const [testResult, setTestResult] = useState<DbisamConnectionTestResult | null>(null);
  const [schemaResult, setSchemaResult] = useState<DbisamSchemaResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { mutateAsync: testConnection } = useTestDbisamConnection();
  const { mutateAsync: scanDatabase } = useScanDbisamDatabase();

  const handleDriverCheck = async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      // Test with a minimal connection string to check driver availability
      const testConnString = 'Driver={DBISAM 4 ODBC Driver};Database=C:\\test;';
      const result = await testConnection({ connectionString: testConnString });

      setDriverInstalled(result.driverInstalled);

      if (result.driverInstalled) {
        setCurrentStep('connection-config');
      } else {
        setErrorMessage('DBISAM ODBC driver not detected. Please install the driver before continuing.');
      }
    } catch (error) {
      setDriverInstalled(false);
      setErrorMessage('Unable to detect DBISAM ODBC driver. Please ensure it is installed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const result = await testConnection({ connectionString });

      if (result.status === 'connected') {
        setTestResult(result);
        setCurrentStep('schema-scan');
      } else {
        setErrorMessage(result.message || 'Connection test failed');
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Connection test failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSchemaScan = async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const result = await scanDatabase(connectionString);
      setSchemaResult(result);
      setCurrentStep('complete');
    } catch (error: any) {
      setErrorMessage(error.message || 'Schema scan failed');
    } finally {
      setIsLoading(false);
    }
  };

  const buildConnectionString = () => {
    if (databasePath.trim()) {
      setConnectionString(`Driver={DBISAM 4 ODBC Driver};Database=${databasePath.trim()};`);
      setCurrentStep('test-connection');
    } else {
      setErrorMessage('Please provide a valid database path');
    }
  };

  const handleComplete = () => {
    if (onComplete) {
      onComplete(connectionString);
    }
  };

  const renderDriverCheck = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-cyan-500/10 mb-4">
            <svg className="w-8 h-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">DBISAM Driver Check</h3>
          <p className="text-sm text-slate-400 mb-6">
            Checking if DBISAM ODBC driver is installed...
          </p>
          <button
            onClick={handleDriverCheck}
            disabled={isLoading}
            className="rounded-lg bg-cyan-500 px-6 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            {isLoading ? 'Checking...' : 'Check Driver'}
          </button>
        </div>
      </div>
      {errorMessage && (
        <div className="p-4 rounded-lg bg-red-900/20 border border-red-700/50">
          <p className="text-sm text-red-300">{errorMessage}</p>
          <p className="text-xs text-red-400 mt-2">
            Download and install the DBISAM 4 ODBC driver from ElevateSoft.
          </p>
        </div>
      )}
    </div>
  );

  const renderConnectionConfig = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white mb-2">Configure Database Connection</h3>
      <p className="text-sm text-slate-400 mb-4">
        Enter the path to your DBISAM database directory
      </p>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Database Path</label>
        <input
          type="text"
          value={databasePath}
          onChange={(e) => setDatabasePath(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
          placeholder="D:\IQRetail\Data"
        />
        <p className="mt-1 text-xs text-slate-500">
          Enter the full path to the directory containing your DBISAM database files
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Connection String Preview</label>
        <div className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-xs text-slate-400 font-mono">
          {databasePath
            ? `Driver={DBISAM 4 ODBC Driver};Database=${databasePath};`
            : 'Enter a database path to see the connection string'}
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          onClick={buildConnectionString}
          disabled={!databasePath.trim() || isLoading}
          className="rounded-lg bg-cyan-500 px-6 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-400 disabled:opacity-50"
        >
          Next
        </button>
        {onCancel && (
          <button
            onClick={onCancel}
            className="rounded-lg bg-slate-700 px-6 py-2 text-sm font-semibold text-white transition hover:bg-slate-600"
          >
            Cancel
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="p-4 rounded-lg bg-red-900/20 border border-red-700/50">
          <p className="text-sm text-red-300">{errorMessage}</p>
        </div>
      )}
    </div>
  );

  const renderTestConnection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white mb-2">Test Connection</h3>
      <p className="text-sm text-slate-400 mb-4">
        Verify connectivity to your DBISAM database
      </p>

      <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-700">
        <p className="text-xs font-medium text-slate-300 mb-1">Connection String:</p>
        <p className="text-xs text-slate-400 font-mono break-all">{connectionString}</p>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          onClick={handleTestConnection}
          disabled={isLoading}
          className="rounded-lg bg-cyan-500 px-6 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-400 disabled:opacity-50"
        >
          {isLoading ? 'Testing...' : 'Test Connection'}
        </button>
        <button
          onClick={() => setCurrentStep('connection-config')}
          disabled={isLoading}
          className="rounded-lg bg-slate-700 px-6 py-2 text-sm font-semibold text-white transition hover:bg-slate-600"
        >
          Back
        </button>
      </div>

      {testResult && (
        <div className="p-4 rounded-lg bg-emerald-900/20 border border-emerald-700/50">
          <p className="text-sm text-emerald-300">
            ✓ Connected successfully to {testResult.databaseName}
          </p>
          <p className="text-xs text-emerald-400 mt-1">
            Found {testResult.tableCount} tables
          </p>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-lg bg-red-900/20 border border-red-700/50">
          <p className="text-sm text-red-300">{errorMessage}</p>
        </div>
      )}
    </div>
  );

  const renderSchemaScan = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white mb-2">Scan Database Schema</h3>
      <p className="text-sm text-slate-400 mb-4">
        Extract table and column information from your database
      </p>

      <div className="p-4 rounded-lg bg-emerald-900/20 border border-emerald-700/50 mb-4">
        <p className="text-sm text-emerald-300">✓ Connection successful</p>
        <p className="text-xs text-emerald-400 mt-1">
          Database: {testResult?.databaseName} ({testResult?.tableCount} tables)
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleSchemaScan}
          disabled={isLoading}
          className="rounded-lg bg-cyan-500 px-6 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-400 disabled:opacity-50"
        >
          {isLoading ? 'Scanning...' : 'Scan Schema'}
        </button>
        <button
          onClick={() => setCurrentStep('complete')}
          disabled={isLoading}
          className="rounded-lg bg-slate-700 px-6 py-2 text-sm font-semibold text-white transition hover:bg-slate-600"
        >
          Skip Scan
        </button>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-lg bg-red-900/20 border border-red-700/50">
          <p className="text-sm text-red-300">{errorMessage}</p>
        </div>
      )}
    </div>
  );

  const renderComplete = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/10 mb-4">
            <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Setup Complete!</h3>
          <p className="text-sm text-slate-400 mb-6">
            Your DBISAM database is configured and ready to use
          </p>
        </div>
      </div>

      {schemaResult && (
        <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-700 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Database:</span>
            <span className="text-white font-medium">{schemaResult.databaseName}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Tables:</span>
            <span className="text-white font-medium">{schemaResult.tableCount}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Database Type:</span>
            <span className="text-white font-medium">{schemaResult.databaseType}</span>
          </div>
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <button
          onClick={handleComplete}
          className="rounded-lg bg-emerald-500 px-6 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400"
        >
          Finish
        </button>
      </div>
    </div>
  );

  const getStepIndicator = () => {
    const steps = [
      { id: 'driver-check', label: 'Driver' },
      { id: 'connection-config', label: 'Configure' },
      { id: 'test-connection', label: 'Test' },
      { id: 'schema-scan', label: 'Scan' },
      { id: 'complete', label: 'Complete' }
    ];

    const currentIndex = steps.findIndex(s => s.id === currentStep);

    return (
      <div className="flex items-center justify-between mb-8">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition ${
                  index <= currentIndex
                    ? 'bg-cyan-500 text-slate-900'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {index < currentIndex ? '✓' : index + 1}
              </div>
              <span className={`text-xs mt-2 ${index <= currentIndex ? 'text-slate-300' : 'text-slate-600'}`}>
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`h-0.5 flex-1 transition ${
                  index < currentIndex ? 'bg-cyan-500' : 'bg-slate-800'
                }`}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-slate-900/40">
      <h2 className="text-xl font-semibold text-white mb-2">DBISAM Database Setup</h2>
      <p className="text-sm text-slate-400 mb-6">
        Configure your DBISAM database connection in a few simple steps
      </p>

      {getStepIndicator()}

      <div className="mt-6">
        {currentStep === 'driver-check' && renderDriverCheck()}
        {currentStep === 'connection-config' && renderConnectionConfig()}
        {currentStep === 'test-connection' && renderTestConnection()}
        {currentStep === 'schema-scan' && renderSchemaScan()}
        {currentStep === 'complete' && renderComplete()}
      </div>
    </div>
  );
};
