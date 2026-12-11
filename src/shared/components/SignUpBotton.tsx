import { Link } from 'react-router-dom';

type Props = {
    variant?: "primary" | "secondary";
    className?: string;
    children?: React.ReactNode;
    to?: string;
};

const SignUpButton = ({ variant = "primary", className = "", children, to = "/auth/signup" }: Props) => {
    const base = "inline-flex items-center justify-center h-11 px-4 rounded-xl text-sm font-medium font-inter transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2";
    const variants = {
        primary: "font-semibold bg-primary-500 text-white shadow-md shadow-primary-500/25 hover:-translate-y-0.5 hover:bg-primary-600",
        secondary: "bg-gray-100 text-gray-900 hover:bg-gray-200",
    };
    return (
        <Link to={to} className={`${base} ${variants[variant]} ${className}`}>
            {children}
        </Link>
    );
};

export default SignUpButton;
