CREATE TABLE public.schedule_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  kind text NOT NULL DEFAULT 'class',
  subject text,
  teacher text,
  room text,
  start_time text NOT NULL,
  end_time text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.schedule_entries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedule_entries TO authenticated;
GRANT ALL ON public.schedule_entries TO service_role;

ALTER TABLE public.schedule_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view the schedule" ON public.schedule_entries FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Signed-in users can manage the schedule" ON public.schedule_entries FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER schedule_entries_updated_at BEFORE UPDATE ON public.schedule_entries
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.schedule_entries REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.schedule_entries;

INSERT INTO public.schedule_entries (day, sort_order, kind, subject, teacher, room, start_time, end_time) VALUES
('Monday',1,'class','Programming Fundamentals','Dr. Ayesha Khan','C-201','9:00 AM','10:30 AM'),
('Monday',2,'class','Applied Physics','Mr. Bilal Raza','B-105','10:30 AM','12:00 PM'),
('Monday',3,'break',NULL,NULL,NULL,'12:00 PM','1:00 PM'),
('Monday',4,'class','Calculus & Analytical Geometry','Ms. Hira Nadeem','C-204','1:00 PM','2:30 PM'),
('Tuesday',1,'class','English Composition','Ms. Hira Nadeem','C-110','9:30 AM','11:00 AM'),
('Tuesday',2,'break',NULL,NULL,NULL,'11:00 AM','12:00 PM'),
('Tuesday',3,'class','Introduction to ICT','Mr. Usman Sheikh','Lab-3','12:00 PM','1:30 PM'),
('Wednesday',1,'class','Programming Fundamentals (Lab)','Mr. Usman Sheikh','Lab-3','9:00 AM','10:30 AM'),
('Wednesday',2,'class','Islamic Studies','Dr. Saad Iqbal','C-201','10:30 AM','12:00 PM'),
('Wednesday',3,'break',NULL,NULL,NULL,'12:00 PM','1:00 PM'),
('Wednesday',4,'class','Calculus & Analytical Geometry','Ms. Hira Nadeem','C-204','1:00 PM','2:30 PM'),
('Thursday',1,'class','Applied Physics','Mr. Bilal Raza','B-105','11:00 AM','12:30 PM'),
('Thursday',2,'break',NULL,NULL,NULL,'12:30 PM','1:30 PM'),
('Thursday',3,'class','Discrete Structures','Dr. Ayesha Khan','C-201','1:30 PM','3:00 PM'),
('Thursday',4,'break',NULL,NULL,NULL,'3:00 PM','5:00 PM'),
('Thursday',5,'class','Pakistan Studies','Dr. Saad Iqbal','C-110','5:00 PM','6:30 PM'),
('Friday',1,'class','Discrete Structures','Dr. Ayesha Khan','C-110','9:00 AM','10:30 AM'),
('Friday',2,'break',NULL,NULL,NULL,'12:00 PM','2:30 PM'),
('Friday',3,'class','Introduction to ICT','Mr. Usman Sheikh','Lab-3','2:30 PM','4:00 PM');