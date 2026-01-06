import { useNavigate } from 'react-router-dom';
import './redirect.css';

export default function RedirectSignup() {
  const navigate = useNavigate();

  return (
    <div className="redirect-bg">
      <div className="redirect-container">

        {/* OZU LOGO */}
        <img src="/ozu-logo.png" alt="OZU" className="redirect-logo" />

        {/* VERIFIED HEADING */}
        <h2 className="redirect-heading">You are verified</h2>

        {/* ILLUSTRATION */}
        <img src="/hands_4.png" alt="Verified" className="redirect-illustration" />

        {/* SIGNUP BUTTON (styled like Register Now) */}
        <button
          className="redirect-btn-main"
          onClick={() => navigate('/login')}
        >
          Go to Login
        </button>

      </div>
    </div>
  );
}
