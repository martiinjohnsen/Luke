begin;
do $$ declare n integer; begin
  select count(*) into n from public.luke_door_media(jsonb_build_object('doors',jsonb_build_array(jsonb_build_object('day',3,
    'number',jsonb_build_object('prompt','Velg','explanation','Bra!','explanationImage','luke-media:a/b/1.jpg'),
    'memory',jsonb_build_object('cards',jsonb_build_array('sym:star'),'explanationAudio','luke-media:a/b/2.webm'),
    'puzzle',jsonb_build_object('image','luke-media:a/b/3.jpg')))));
  assert n=3,'Comment media on entry competitions are door media, got '||n;
end $$;
rollback;
select 'Comment image and audio on number, challenge, memory and puzzle count as door media' as result;
