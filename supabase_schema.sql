-- Enable RLS
alter table auth.users enable row level security;

-- Create Files Table
create table public.files (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  size text,
  type text,
  data jsonb, -- Stores the actual sheet data structure
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS for Files
alter table public.files enable row level security;

create policy "Users can view their own files"
on public.files for select
using (auth.uid() = user_id);

create policy "Users can insert their own files"
on public.files for insert
with check (auth.uid() = user_id);

create policy "Users can update their own files"
on public.files for update
using (auth.uid() = user_id);

create policy "Users can delete their own files"
on public.files for delete
using (auth.uid() = user_id);

-- Create Chat Messages Table
create table public.chat_messages (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  file_id uuid references public.files on delete cascade,
  role text not null check (role in ('user', 'model')),
  content text not null,
  created_at timestamptz default now()
);

-- Enable RLS for Chat Messages
alter table public.chat_messages enable row level security;

create policy "Users can view their own chat messages"
on public.chat_messages for select
using (auth.uid() = user_id);

create policy "Users can insert their own chat messages"
on public.chat_messages for insert
with check (auth.uid() = user_id);

-- Storage Bucket for raw files (optional, if we want to store originals)
insert into storage.buckets (id, name, public) 
values ('user_uploads', 'user_uploads', false);

create policy "Authenticated users can upload files"
on storage.objects for insert
with check (bucket_id = 'user_uploads' and auth.role() = 'authenticated');

create policy "Users can view their own files"
on storage.objects for select
using (bucket_id = 'user_uploads' and auth.uid() = owner);
