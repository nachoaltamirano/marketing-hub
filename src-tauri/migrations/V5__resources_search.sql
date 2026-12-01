-- Recursos shipped. Additive only.
CREATE TRIGGER trg_resources_ai AFTER INSERT ON resources BEGIN
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('resource', NEW.id, NEW.title, NEW.url);
END;

CREATE TRIGGER trg_resources_au AFTER UPDATE ON resources BEGIN
    DELETE FROM search_index WHERE entity_type = 'resource' AND entity_id = OLD.id;
    INSERT INTO search_index(entity_type, entity_id, title, body)
    VALUES ('resource', NEW.id, NEW.title, NEW.url);
END;

CREATE TRIGGER trg_resources_ad AFTER DELETE ON resources BEGIN
    DELETE FROM search_index WHERE entity_type = 'resource' AND entity_id = OLD.id;
END;
