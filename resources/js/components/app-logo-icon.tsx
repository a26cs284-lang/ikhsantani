import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 23C12.5 23 8 18.5 8 11.5C15 11.5 19.5 16 19 23Z" />
            <path d="M21 18C21 11.5 25.5 7 32 7C32 13.5 27.5 18 21 18Z" />
            <path d="M18.6 15.5C18.6 14.672 19.227 14 20 14C20.773 14 21.4 14.672 21.4 15.5V31.5H18.6V15.5Z" />
            <path d="M11 33C11 31.343 15.029 30 20 30C24.971 30 29 31.343 29 33C29 33.828 28.328 34.5 27.5 34.5H12.5C11.672 34.5 11 33.828 11 33Z" />
        </svg>
    );
}
