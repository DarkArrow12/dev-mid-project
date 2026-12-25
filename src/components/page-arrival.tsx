import { useFocusEffect } from 'expo-router';
import Head from 'expo-router/head';
import { useCallback, type RefObject } from 'react';
import type { HostInstance } from 'react-native';

const APP_NAME = 'Ski group app';

/** The browser itself announces the first page, so only later ones need our help. */
let isFirstPage = true;

interface PageArrivalProps {
  title: string;
  /** The page's main area. */
  main: RefObject<HostInstance | null>;
}

/**
 * Tells the browser that a new page is open. A link inside the app doesn't load a new page, so
 * without this the tab keeps its old name, a screen reader says nothing, and the Tab key starts
 * from an odd place.
 */
export function PageArrival({ title, main }: PageArrivalProps) {
  useFocusEffect(
    useCallback(() => {
      if (!isFirstPage) main.current?.focus();
      isFirstPage = false;
    }, [main]),
  );
  return (
    <Head>
      <title>{`${title} | ${APP_NAME}`}</title>
    </Head>
  );
}
