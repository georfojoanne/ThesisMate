import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/theme';
import { initializeDatabase, ThesisMateDatabase } from '@/db/database';

type ProviderState =
  | { status: 'loading'; database: null; error: null }
  | { status: 'ready'; database: ThesisMateDatabase; error: null }
  | { status: 'error'; database: null; error: Error };

type DatabaseContextValue = {
  database: ThesisMateDatabase;
  dataVersion: number;
  notifyDataChanged: () => void;
};

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

export function useDatabase() {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase must be used inside DatabaseProvider');
  }
  return context.database;
}

export function useDatabaseSync() {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabaseSync must be used inside DatabaseProvider');
  }
  return { dataVersion: context.dataVersion, notifyDataChanged: context.notifyDataChanged };
}

export function DatabaseProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<ProviderState>({
    status: 'loading',
    database: null,
    error: null,
  });
  const [dataVersion, setDataVersion] = useState(0);
  const notifyDataChanged = useCallback(() => {
    setDataVersion((version) => version + 1);
  }, []);

  const loadDatabase = () => {
    initializeDatabase()
      .then((database) => setState({ status: 'ready', database, error: null }))
      .catch((error: unknown) => {
        const normalizedError = error instanceof Error ? error : new Error(String(error));
        setState({ status: 'error', database: null, error: normalizedError });
      });
  };

  useEffect(() => {
    let mounted = true;
    initializeDatabase()
      .then((database) => {
        if (mounted) {
          setState({ status: 'ready', database, error: null });
        }
      })
      .catch((error: unknown) => {
        if (mounted) {
          const normalizedError = error instanceof Error ? error : new Error(String(error));
          setState({ status: 'error', database: null, error: normalizedError });
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (state.status === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Brand.primary} />
        <Text style={styles.title}>Preparing ThesisMate</Text>
        <Text style={styles.message}>Setting up your offline project workspace…</Text>
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Database unavailable</Text>
        <Text style={styles.message}>{state.error.message}</Text>
        <Pressable
          onPress={() => {
            setState({ status: 'loading', database: null, error: null });
            loadDatabase();
          }}
          style={styles.retry}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <DatabaseContext.Provider value={{ database: state.database, dataVersion, notifyDataChanged }}>
      {children}
    </DatabaseContext.Provider>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: '#F7F8FC',
  },
  title: {
    color: '#17213A',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 16,
    textAlign: 'center',
  },
  message: {
    color: '#6F7892',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    maxWidth: 330,
    textAlign: 'center',
  },
  retry: {
    backgroundColor: Brand.primary,
    borderRadius: 12,
    marginTop: 18,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
