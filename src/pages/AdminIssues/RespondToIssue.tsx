import { useState } from 'react';
import { ShipmentIssue } from '@/types/issue';
import { IssuesAPI } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Repeat,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';

interface RespondToIssueProps {
  issue: ShipmentIssue;
  onSuccess: () => void;
  onCancel?: () => void;
}

export default function RespondToIssue({ issue, onSuccess, onCancel }: RespondToIssueProps) {
  const [action, setAction] =
    useState<'redeliver' | 'return_to_shop'>('redeliver');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!message.trim()) {
      setError('Please enter instructions for the rider');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await IssuesAPI.respond(issue.id, {
        action,
        message: message.trim(),
      });

      toast.success('Response sent to rider successfully!');
      setMessage('');
      onSuccess();
    } catch (err) {
      console.error('Failed to send response:', err);
      setError(err instanceof Error ? err.message : 'Failed to send response');
      toast.error('Failed to send response. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setMessage('');
    setError(null);
    onCancel?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="
        bg-white
        rounded-[20px]
        border border-[#E6E6E6]
        p-5
        space-y-4
      "
    >
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h3 className="text-[16px] font-semibold text-[#1F1F24]">
          Respond to issue
        </h3>

        <p className="text-[13px] font-medium text-[#6B6B6F]">
          Shipment #{issue.shipmentId}
        </p>
      </div>

      {/* ACTION SELECT */}
      <div className="relative">
        <select
          value={action}
          onChange={(e) =>
            setAction(e.target.value as 'redeliver' | 'return_to_shop')
          }
          disabled={loading}
          className="
            w-full
            h-[52px]
            appearance-none
            rounded-[14px]
            border-2 border-[#8C8C91]
            pl-12
            pr-12
            text-[15px]
            font-medium
            text-[#1F1F24]
            bg-white
            focus:outline-none
            focus:border-[#FFCA28]
            disabled:opacity-50
            disabled:cursor-not-allowed
          "
        >
          <option value="redeliver">Re-deliver to customer</option>
          <option value="return_to_shop">Return to shop</option>
        </select>

        {/* LEFT ICON */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#1F1F24] pointer-events-none">
          {action === 'redeliver' ? (
            <Repeat size={20} strokeWidth={2.5} />
          ) : (
            <RotateCcw size={20} strokeWidth={2.5} />
          )}
        </div>

        {/* RIGHT ICON */}
        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[#1F1F24] pointer-events-none">
          <ChevronDown size={20} strokeWidth={2.5} />
        </div>
      </div>

      {/* MESSAGE */}
      <div>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Instructions for the Rider"
          rows={4}
          disabled={loading}
          className="
            w-full
            rounded-[14px]
            border-2 border-[#C9CBD1]
            px-4 py-3
            text-[14px]
            text-[#1F1F24]
            placeholder:text-[#8C8C91]
            resize-none
            focus:outline-none
            focus:border-[#FFCA28]
            disabled:opacity-50
            disabled:cursor-not-allowed
          "
          required
        />

        <p className="mt-1 text-[12px] text-[#8C8C91]">
          Example: Visit customer after 2pm
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <div
          className="
            rounded-lg
            bg-red-50
            border border-red-200
            px-3 py-2
            text-[13px]
            text-red-600
            font-medium
          "
        >
          {error}
        </div>
      )}

      {/* BUTTONS */}
      <div className="space-y-3">
        {/* SUBMIT */}
        <button
          type="submit"
          disabled={loading || !message.trim()}
          className="
            w-full
            h-[52px]
            rounded-[16px]
            bg-[#FFCA28]
            text-[16px]
            font-semibold
            text-black
            hover:bg-[#FFD54F]
            disabled:opacity-50
            disabled:cursor-not-allowed
            transition-colors
          "
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Sending…
            </span>
          ) : (
            'Send Instructions'
          )}
        </button>

        {/* CANCEL */}
        <button
          type="button"
          onClick={handleCancel}
          disabled={loading}
          className="
            w-full
            h-[48px]
            rounded-[14px]
            border-2 border-[#E6E6E6]
            text-[15px]
            font-medium
            text-[#6B6B6F]
            hover:bg-[#F5F5F5]
            disabled:opacity-50
            disabled:cursor-not-allowed
            transition-colors
          "
        >
          Cancel
        </button>
      </div>
    </form>
  );
}