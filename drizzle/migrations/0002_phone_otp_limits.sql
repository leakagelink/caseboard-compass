CREATE TABLE public.phone_otp_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), phone text NOT NULL, ip text NOT NULL, kind text NOT NULL CHECK (kind IN ('send','check')), created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.phone_otp_events TO service_role;
ALTER TABLE public.phone_otp_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX phone_otp_events_phone_idx ON public.phone_otp_events (phone, kind, created_at);
CREATE INDEX phone_otp_events_ip_idx ON public.phone_otp_events (ip, kind, created_at);