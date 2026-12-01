-- Topics are now searchable (Temas view + creation shipped). Additive only.
CREATE TRIGGER trg_topics_ai AFTER INSERT ON topics BEGIN
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('topic', NEW.id, NEW.name, '');
END;

CREATE TRIGGER trg_topics_au AFTER UPDATE ON topics BEGIN
    DELETE FROM search_index WHERE entity_type = 'topic' AND entity_id = OLD.id;
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('topic', NEW.id, NEW.name, '');
END;

CREATE TRIGGER trg_topics_ad AFTER DELETE ON topics BEGIN
    DELETE FROM search_index WHERE entity_type = 'topic' AND entity_id = OLD.id;
END;
