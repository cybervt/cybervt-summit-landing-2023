/* React imports */
import React from 'react';

/* Next.js imports */
import type {NextPage} from 'next';
import type {AppProps} from 'next/app';
import Head from 'next/head';
import {useRouter} from 'next/router';

import BaseLayout from '../components/layout';
import '../styles/global.css';

type NextPageWithLayout = NextPage & {
	getLayout?: (page: React.ReactElement) => React.ReactNode;
};

type AppPropsWithLayout = AppProps & {
	Component: NextPageWithLayout;
};

export default function MyApp({Component, pageProps}: AppPropsWithLayout) {
	const {basePath} = useRouter();
	return (
		<>
			<Head>
				<link rel='icon' type='image/svg+xml' href={`${basePath}/favicon.svg`}/>
			</Head>
			<BaseLayout>
				<Component {...pageProps}/>
				<div className='crt-overlay' aria-hidden='true'/>
				<div className='crt-sweep' aria-hidden='true'/>
			</BaseLayout>
		</>
	);
}
