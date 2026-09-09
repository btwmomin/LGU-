DELETE FROM public.schedule_entries WHERE true;

INSERT INTO public.schedule_entries (day, sort_order, kind, subject, teacher, room, start_time, end_time) VALUES
('Monday',1,'class','Application of Information & Communication Technologies','Saima Yousaf (Lect.)','Lab 51 OB','09:30','11:00'),
('Monday',2,'class','Programming Fundamentals','Khola Farooq (Sr. Lect.)','Room 21 NB','11:00','12:30'),
('Monday',3,'break','Break',NULL,NULL,'12:30','14:00'),
('Monday',4,'class','Application of Information & Communication Technologies','Saima Yousaf (Lect.)','Room 17 NB','14:00','16:00'),

('Tuesday',1,'class','Functional English','Javaria Tariq','Room 21 NB','10:00','11:30'),
('Tuesday',2,'break','Break',NULL,NULL,'11:30','12:30'),
('Tuesday',3,'class','Programming Fundamentals','Khola Farooq (Sr. Lect.)','Room 18 NB','12:30','14:00'),

('Wednesday',1,'class','Applied Physics','Irfan Aslam','Room 32 NB','09:00','11:00'),
('Wednesday',2,'class','Discrete Structures','Dr M Naeem Aslam','Room 25 NB','11:00','12:30'),
('Wednesday',3,'class','Applied Physics - Lab','Irfan Aslam','Lab 82 OB (General Physics Lab)','12:30','14:00'),

('Thursday',1,'class','Functional English','Javaria Tariq','Room 19 NB','08:00','09:30'),
('Thursday',2,'break','Break',NULL,NULL,'09:30','11:00'),
('Thursday',3,'class','Discrete Structures','Dr M Naeem Aslam','Room 25 NB','11:00','12:30'),
('Thursday',4,'break','Break',NULL,NULL,'12:30','14:00'),
('Thursday',5,'class','Application of Information & Communication Technologies - Lab','Saima Yousaf (Lect.)','Lab 21 OB','14:00','15:30'),

('Friday',1,'class','Programming Fundamentals Lab','Ifra Shahzad (Asst. Lect.)','Lab 78 OB','09:30','11:00'),
('Friday',2,'class','Programming Fundamentals Lab','Ifra Shahzad (Asst. Lect.)','Lab 78 OB','11:00','12:30');