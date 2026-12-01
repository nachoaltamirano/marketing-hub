-- Follow-ups view/creation shipped. Additive only.
CREATE TRIGGER trg_follow_ups_ai AFTER INSERT ON follow_ups BEGIN
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('follow_up', NEW.id, NEW.title, '');
END;

CREATE TRIGGER trg_follow_ups_au AFTER UPDATE ON follow_ups BEGIN
    DELETE FROM search_index WHERE entity_type = 'follow_up' AND entity_id = OLD.id;
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('follow_up', NEW.id, NEW.title, '');
END;

CREATE TRIGGER trg_follow_ups_ad AFTER DELETE ON follow_ups BEGIN
    DELETE FROM search_index WHERE entity_type = 'follow_up' AND entity_id = OLD.id;
END;
